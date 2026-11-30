const { isObjectIdOrHexString } = require("mongoose");
const Transportation = require("../models/Transportation");
const cloudinary = require("../config/cloudinary");

const minute = 60 * 1000;

const utcMillis = (value) => {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return NaN;
  const date = new Date(value + ":00Z");
  return Number.isFinite(+date) && date.toISOString().slice(0, 16) === value ? +date : NaN;
};

const resolveTime = (local, timeZone, label) => {
  const wallTime = utcMillis(local);
  if (!Number.isFinite(wallTime)) throw new SyntaxError(label + " date and time are invalid");

  let formatter;
  try {
    if (!/^[A-Za-z][A-Za-z0-9_+-]*(?:\/[A-Za-z0-9_+-]+)*$/.test(timeZone)) throw new RangeError();
    formatter = new Intl.DateTimeFormat("en-GB", {
      timeZone,
      year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", hourCycle: "h23",
    });
  } catch {
    throw new SyntaxError(label + " time zone must be a valid IANA time zone");
  }

  const wallAt = (instant) => {
    const parts = Object.fromEntries(formatter.formatToParts(instant).map(({ type, value }) => [type, value]));
    return utcMillis(parts.year.padStart(4, "0") + "-" + parts.month + "-" + parts.day + "T" + parts.hour + ":" + parts.minute);
  };

  // Sample both sides of a possible offset change. Round-trip candidates to detect skipped or repeated times.
  const offsets = new Set();
  for (const hours of [-36, -12, 0, 12, 36]) {
    const instant = wallTime + hours * 60 * minute;
    offsets.add(wallAt(instant) - instant);
  }
  const matches = [...offsets].map((offset) => wallTime - offset)
    .filter((instant) => Number.isFinite(instant) && wallAt(instant) === wallTime);
  if (matches.length !== 1) {
    throw new SyntaxError(label + " local time is skipped or repeated in the selected time zone. Choose an unambiguous time.");
  }
  return new Date(matches[0]);
};

const getDetails = (type, input) => {
  const fields = Transportation.getFields(type);
  if (!fields) throw new SyntaxError("Select a valid transportation type");

  const details = {};
  for (const [name, kind] of Object.entries(fields)) {
    const value = input[name];
    if (kind === "status") {
      details[name] = value ?? "PENDING";
    } else if (kind === "amount" || kind === "integer") {
      if (value === undefined || value === null || value === "") continue;
      if (typeof value !== "number" || !Number.isFinite(value) || value < 0 || (kind === "integer" && !Number.isInteger(value))) {
        throw new SyntaxError(name + " must be a non-negative " + (kind === "integer" ? "whole number" : "number"));
      }
      details[name] = value;
    } else if (kind === "names") {
      if (value === undefined) continue;
      if (!Array.isArray(value) || value.some((item) => typeof item !== "string" || !item.trim())) {
        throw new SyntaxError("Passenger names must be a list of non-empty names");
      }
      details[name] = value.map((item) => item.trim());
    } else {
      if (value !== undefined && typeof value !== "string") throw new SyntaxError(name + " must be text");
      const text = value?.trim();
      if ((kind === "requiredText" || kind === "transferType") && !text) {
        throw new SyntaxError(name + " is required");
      }
      if (text !== undefined) details[name] = text;
    }
  }

  if (type === "Transfer") {
    if (!Number.isFinite(utcMillis(details.transferDate + "T" + details.pickupTime))) {
      throw new SyntaxError("Transfer date and pickup time are invalid");
    }
  } else if (type !== "Flight") {
    details.departureAt = resolveTime(details.departureLocal, details.departureTimeZone, "Departure");
    details.arrivalAt = resolveTime(details.arrivalLocal, details.arrivalTimeZone, "Arrival");
    if (details.arrivalAt < details.departureAt) throw new SyntaxError("Arrival cannot be before departure");
    details.durationMinutes = (details.arrivalAt - details.departureAt) / minute;
  }

  return details;
};

const detailResponse = (transportation) => {
  if (transportation.type !== "Flight") return transportation;
  const record = transportation.toObject();
  const fields = Object.keys(Transportation.getFields("Flight"));
  record.details = Object.fromEntries(fields.map((name) => [name, record.details?.[name]]));
  return record;
};

const uploadVehicleImage = async (file) => {
  const config = cloudinary.config();
  if (!config.cloud_name || !config.api_key || !config.api_secret) {
    throw Object.assign(new Error("Vehicle uploads require Cloudinary configuration"), { status: 503 });
  }

  return new Promise((resolve, reject) => {
    cloudinary.uploader.upload_stream({ resource_type: "image", folder: "transfers" }, (error, result) => {
      if (error) reject(error);
      else resolve(result);
    }).end(file.buffer);
  });
};

const saveTransportation = async (req, res, transportation, creating) => {
  let uploaded;
  try {
    const body = req.body ?? {};
    const submitted = req.is("multipart/form-data") && typeof body.details === "string"
      ? JSON.parse(body.details)
      : body.details;
    if (submitted !== undefined && (!submitted || typeof submitted !== "object" || Array.isArray(submitted))) {
      throw new SyntaxError("Transportation details must be an object");
    }
    const type = body.type ?? transportation.type;
    const active = req.is("multipart/form-data") && ["true", "false"].includes(body.isActive)
      ? body.isActive === "true"
      : body.isActive;
    if (active !== undefined && typeof active !== "boolean") throw new SyntaxError("Active status must be a boolean");
    if (req.file && type !== "Transfer") throw new SyntaxError("Vehicle images are only available for transfers");

    const existingFlight = !creating && transportation.type === "Flight" && type === "Flight";
    if (creating || submitted !== undefined || Object.hasOwn(body, "type")) {
      const previous = type === transportation.type ? transportation.details?.toObject() : {};
      const details = getDetails(type, { ...previous, ...submitted });
      if (existingFlight) {
        // Patch master fields in place to preserve legacy data.
        for (const [name, value] of Object.entries(details)) transportation.set("details." + name, value);
      } else {
        transportation.set({ type, details });
      }
    }
    if (active !== undefined) transportation.isActive = active;

    if (!existingFlight) await transportation.validate();
    if (req.file) {
      uploaded = await uploadVehicleImage(req.file);
      transportation.details.vehicleImage = uploaded.secure_url;
    }

    await transportation.save({ validateModifiedOnly: existingFlight });
    res.status(creating ? 201 : 200).json({ success: true, transportation: detailResponse(transportation) });
  } catch (error) {
    if (uploaded?.public_id) {
      await cloudinary.uploader.destroy(uploaded.public_id).catch(() => {
        console.error("Could not clean up an unsaved transfer image");
      });
    }
    if (error instanceof SyntaxError || error.name === "ValidationError" || error.name === "CastError") {
      return res.status(400).json({ success: false, message: error.message });
    }
    if (error.name === "VersionError") {
      return res.status(409).json({ success: false, message: "This record changed. Reload it before saving again." });
    }
    if (error.status === 503) {
      return res.status(503).json({ success: false, message: error.message });
    }
    if (error.http_code) {
      return res.status(502).json({ success: false, message: "Cloudinary could not upload the vehicle image" });
    }

    console.error("Save Transportation Error:", error.message);
    return res.status(500).json({ success: false, message: "Failed to save transportation" });
  }
};

const createTransportation = (req, res) => saveTransportation(req, res, new Transportation(), true);

const getTransportations = async (req, res) => {
  try {
    const { search, type, bookingStatus, status } = req.query;
    const filter = {};
    if (type !== undefined && !Transportation.getFields(type)) {
      return res.status(400).json({ success: false, message: "Invalid transportation type" });
    }
    if (bookingStatus !== undefined && !Transportation.bookingStatuses.includes(bookingStatus)) {
      return res.status(400).json({ success: false, message: "Invalid booking status" });
    }
    if (status !== undefined && !["active", "inactive"].includes(status)) {
      return res.status(400).json({ success: false, message: "Invalid active status" });
    }
    if (type) filter.type = type;
    if (bookingStatus) filter["details.bookingStatus"] = bookingStatus;
    if (status) filter.isActive = status === "active";

    if (typeof search === "string" && search.trim()) {
      const pattern = { $regex: RegExp.escape(search.trim()), $options: "i" };
      filter.$or = ["airlineName", "flightNumber", "operatorName", "serviceNumber", "transferType",
        "bookingReference", "passengerNames", "departureAirport", "arrivalAirport",
        "departurePoint", "arrivalPoint", "pickupLocation", "dropOffLocation"]
        .map((name) => ({ ["details." + name]: pattern }));
    }

    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 10));
    const total = await Transportation.countDocuments(filter);
    const totalPages = Math.ceil(total / limit);
    const currentPage = Math.min(Math.max(1, parseInt(req.query.page, 10) || 1), Math.max(1, totalPages));
    const data = await Transportation.find(filter).sort({ createdAt: -1, _id: -1 })
      .skip((currentPage - 1) * limit).limit(limit);

    const records = data.map((record) => {
      if (record.type !== "Flight") return record;
      const flight = detailResponse(record);
      // Existing flight booking statuses still drive the listing and its filter.
      flight.details.bookingStatus = record.details?.bookingStatus;
      return flight;
    });
    res.status(200).json({ success: true, data: records, total, totalPages, currentPage });
  } catch (error) {
    console.error("Get Transportations Error:", error.message);
    res.status(500).json({ success: false, message: "Failed to fetch transportation records" });
  }
};

const getTransportation = async (req, res, update) => {
  if (!isObjectIdOrHexString(req.params.id)) {
    return res.status(400).json({ success: false, message: "Invalid transportation ID" });
  }

  try {
    const transportation = await Transportation.findById(req.params.id);
    if (!transportation) return res.status(404).json({ success: false, message: "Transportation record not found" });
    if (update) return saveTransportation(req, res, transportation, false);
    res.status(200).json({ success: true, transportation: detailResponse(transportation) });
  } catch (error) {
    console.error("Get Transportation Error:", error.message);
    res.status(500).json({ success: false, message: "Failed to load transportation record" });
  }
};

module.exports = {
  createTransportation,
  getTransportations,
  getTransportationById: (req, res) => getTransportation(req, res, false),
  updateTransportation: (req, res) => getTransportation(req, res, true),
};
