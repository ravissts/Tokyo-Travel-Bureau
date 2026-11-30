const { isObjectIdOrHexString } = require("mongoose");
const sanitizeHtml = require("sanitize-html");
const Itinerary = require("../models/Itinerary");
const cloudinary = require("../config/cloudinary");

const basicFields = ["itineraryName", "destination", "tourDescription"];
const dayFields = ["dayTitle", "description", "transferType", "meal", "remarks", "images"];
const active = { isDeleted: { $ne: true } };
const invalid = (message) => new SyntaxError(message);
const pick = (source, fields) => Object.fromEntries(
  fields.filter((field) => Object.hasOwn(source, field)).map((field) => [field, source[field]])
);

const calendarDate = (value, label) => {
  const text = value instanceof Date ? value.toISOString() : value;
  if (typeof text !== "string" || !/^\d{4}-\d{2}-\d{2}(?:T.*)?$/.test(text) ||
      !Number.isFinite(Date.parse(text))) {
    throw invalid(label + " must be a valid date");
  }
  const day = text.slice(0, 10);
  const timestamp = Date.parse(day + "T00:00:00.000Z");
  if (!Number.isFinite(timestamp) || new Date(timestamp).toISOString().slice(0, 10) !== day) {
    throw invalid(label + " must be a valid date");
  }
  return timestamp;
};

const readFields = (source, fields) => {
  const result = pick(source, fields);
  for (const [field, value] of Object.entries(result)) {
    const valid = field === "images"
      ? Array.isArray(value) && Array.from(value).every((url) => typeof url === "string")
      : typeof value === "string";
    if (!valid) throw invalid(field + (field === "images" ? " must be an array of URLs" : " must be text"));
  }
  return result;
};

const legacyImages = (cover, gallery) => [cover, ...(gallery ?? []).map((image) => image?.url)].filter(Boolean);
const isLegacy = (itinerary) => Boolean(itinerary.itineraryId || itinerary.title);

const cleanDescription = (value = "") => value?.includes("<") ? sanitizeHtml(value, {
  allowedTags: ["p", "br", "strong", "b", "em", "i", "u", "s", "h1", "h2", "h3", "ul", "ol", "li", "a", "blockquote", "code", "pre", "hr"],
  allowedAttributes: { a: ["href"], p: ["style"], h1: ["style"], h2: ["style"], h3: ["style"], ol: ["start"] },
  allowedStyles: { "*": { "text-align": [/^(left|center|right|justify)$/] } },
  allowedSchemes: ["http", "https", "mailto", "tel"],
  allowProtocolRelative: false,
}) : (value ?? "");

const buildItinerary = (body, previous) => {
  const savedDays = previous?.days ?? [];
  const replacingDays = Object.hasOwn(body, "days");
  const submitted = replacingDays ? body.days : savedDays;
  if (!Array.isArray(submitted)) throw invalid("days must be an array");

  const used = new Set();
  const originals = [];
  const days = submitted.map((day, index) => {
    if (!day || typeof day !== "object" || Array.isArray(day)) throw invalid("Each day must be an object");
    const prior = replacingDays ? day.previousDayNumber : index + 1;
    if (prior !== undefined && (!Number.isInteger(prior) || !savedDays[prior - 1] || used.has(prior))) {
      throw invalid("Each existing day can be used only once");
    }
    if (prior !== undefined) used.add(prior);
    const old = savedDays[prior - 1] ?? {};
    originals.push(old);
    const { date, ...fields } = {
      date: old.date,
      dayTitle: old.title,
      remarks: old.notes,
      images: legacyImages(old.coverImage, old.galleryImages),
      ...pick(old, dayFields),
      ...readFields(day, dayFields),
      ...pick(day, ["date"]),
    };
    return {
      ...fields,
      description: cleanDescription(fields.description),
      dayNumber: index + 1,
      ...(date == null || date === "" ? {} : { date: new Date(calendarDate(date, "Day " + (index + 1) + " date")) }),
    };
  });

  const basics = {
    itineraryName: previous?.title,
    destination: [...(previous?.destinations?.cities ?? []), ...(previous?.destinations?.countries ?? [])].join(", "),
    tourDescription: previous?.overview,
    ...pick(previous ?? {}, basicFields),
    ...readFields(body, basicFields),
  };

  return { itinerary: new Itinerary({
    ...basics, tourDescription: cleanDescription(basics.tourDescription), totalDays: days.length, days,
  }), originals };
};

// The old unique index allows only one record without an itineraryId.
let indexReady;
const prepareCollection = async () => {
  await Itinerary.init();
  let indexes;
  try {
    indexes = await Itinerary.collection.indexes();
  } catch (error) {
    if (error.code === 26) return; // The first insert will create the collection.
    throw error;
  }

  const obsolete = indexes.find(({ key, unique, sparse, partialFilterExpression }) =>
    key.itineraryId === 1 && Object.keys(key).length === 1 && unique && !sparse && !partialFilterExpression
  );
  if (!obsolete) return;

  await Itinerary.collection.createIndex({ itineraryId: 1 }, {
    name: "unique_legacy_itinerary_id",
    unique: true,
    partialFilterExpression: { itineraryId: { $type: "string" } },
  });
  try {
    await Itinerary.collection.dropIndex(obsolete.name);
  } catch (error) {
    if (error.code !== 27) throw error;
  }
};

const imageUploadError = (error, label) => {
  const code = Number(error.http_code ?? error.error?.http_code);
  const reason = error.message ?? error.error?.message ?? "";
  let status = 502;
  let message = "The image service could not upload " + label + ". Try again.";

  if (code === 401 || code === 403) {
    status = 503;
    message = "Image uploads are unavailable. Check the Cloudinary credentials and upload permissions.";
  } else if ([415, 422].includes(code) || (code === 400 && /invalid image|unsupported|file format|invalid file|image format|failed to decode/i.test(reason))) {
    status = 400;
    message = label + " is unreadable or uses an unsupported format. Export it as JPEG, PNG, or WebP and try again.";
  } else if (code === 413 || /file size too large|maximum file size/i.test(reason)) {
    status = 400;
    message = label + " exceeds the image service's size limit. Choose a smaller image.";
  } else if (code === 429 || code === 420) {
    status = 503;
    message = "The image service is temporarily rate-limiting uploads. Try again shortly.";
  }

  console.warn("Itinerary image upload failed", { image: label, providerStatus: Number.isFinite(code) ? code : undefined, category: status });
  return Object.assign(new Error(message), { status });
};

const uploadImages = async (files, itinerary, uploaded) => {
  const targets = files.map((file) => {
    const dayNumber = Number(file.fieldname.match(/\d+/)[0]);
    const day = itinerary.days[dayNumber - 1];
    if (!day) throw invalid("An image refers to a day outside the itinerary");
    return { dayNumber, images: day.images };
  });

  if (!files.length) return;
  const config = cloudinary.config();
  if (!config.cloud_name || !config.api_key || !config.api_secret) {
    throw Object.assign(new Error("Itinerary file uploads require Cloudinary configuration"), { status: 503 });
  }

  const counts = new Map();
  for (const [index, file] of files.entries()) {
    const { dayNumber, images } = targets[index];
    const imageNumber = (counts.get(dayNumber) ?? 0) + 1;
    counts.set(dayNumber, imageNumber);
    const label = "Day " + dayNumber + " image " + imageNumber;
    const asset = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream({ folder: "itineraries", resource_type: "image" }, (error, result) => {
        if (error) reject(imageUploadError(error, label));
        else if (!result?.secure_url || !result?.public_id) reject(imageUploadError({}, label));
        else resolve(result);
      });
      stream.once("error", (error) => reject(imageUploadError(error, label)));
      stream.end(file.buffer);
    });
    uploaded.push(asset.public_id);
    images.push(asset.secure_url);
  }
};

const failure = (res, status, message) => res.status(status).json({ success: false, message });

const saveItinerary = async (req, res, previous) => {
  const uploaded = [];
  const creating = !previous;
  const body = req.body ?? {};
  try {
    if (!creating && body.__v !== undefined && body.__v !== previous.__v) {
      return failure(res, 409, "This itinerary changed. Reload it before saving again.");
    }

    const { itinerary, originals } = buildItinerary(body, previous);
    await itinerary.validate();
    if (creating) {
      indexReady ??= prepareCollection().catch((error) => {
        indexReady = undefined;
        throw error;
      });
      await indexReady;
    }
    await uploadImages(req.files ?? [], itinerary, uploaded);

    let data;
    if (creating) {
      data = await itinerary.save();
    } else {
      const { _id, ...fields } = itinerary.toObject();
      fields.days = fields.days.map((day, index) => {
        const { date, ...original } = originals[index];
        return { ...original, ...day };
      });
      data = await Itinerary.collection.findOneAndUpdate(
        { _id: previous._id, ...active, __v: previous.__v ?? { $exists: false } },
        { $set: fields, $inc: { __v: 1 } },
        { returnDocument: "after", projection: { assignedAgent: 0 } }
      );
      if (!data) throw Object.assign(new Error("This itinerary changed. Reload it before saving again."), { status: 409 });
    }

    return res.status(creating ? 201 : 200).json({ success: true, data });
  } catch (error) {
    await Promise.allSettled(uploaded.map((id) => cloudinary.uploader.destroy(id)));
    if (error instanceof SyntaxError || ["ValidationError", "CastError"].includes(error.name)) {
      return failure(res, 400, error.message);
    }
    if (error.status) return failure(res, error.status, error.message);
    console.error("Save Itinerary Error:", error);
    return failure(res, 500, "Failed to save itinerary");
  }
};

const createItinerary = (req, res) => saveItinerary(req, res);

const withItinerary = (handler, errorMessage) => async (req, res) => {
  if (!isObjectIdOrHexString(req.params.id)) return failure(res, 400, "Invalid itinerary ID");

  try {
    const itinerary = await Itinerary.findOne({ ...active, _id: req.params.id }).select("-assignedAgent").lean();
    if (!itinerary) return failure(res, 404, "Itinerary not found");
    return await handler(req, res, itinerary);
  } catch (error) {
    console.error(errorMessage, error);
    return failure(res, 500, errorMessage);
  }
};

const updateItinerary = withItinerary(saveItinerary, "Failed to update itinerary");
const getItineraryById = withItinerary(
  (req, res, data) => res.json({ success: true, data }),
  "Failed to fetch itinerary"
);

const getAllItineraries = async (req, res) => {
  try {
    const { search, status, tourType, page, limit } = req.query;
    const filter = { ...active };
    if (typeof status === "string" && status) filter.status = status;
    if (typeof tourType === "string" && tourType) filter.tourType = tourType;
    if (typeof search === "string" && search.trim()) {
      const pattern = { $regex: RegExp.escape(search.trim()), $options: "i" };
      filter.$or = ["itineraryName", "destination", "title", "itineraryId"].map((field) => ({ [field]: pattern }));
    }

    const query = Itinerary.find(filter).select("-assignedAgent").sort({ _id: -1 }).lean();
    if (page === undefined && limit === undefined) {
      return res.json({ success: true, data: await query });
    }

    const perPage = Math.min(100, Math.max(1, parseInt(limit, 10) || 10));
    const total = await Itinerary.countDocuments(filter);
    const totalPages = Math.ceil(total / perPage);
    const currentPage = Math.min(Math.max(1, parseInt(page, 10) || 1), Math.max(1, totalPages));
    const data = await query.skip((currentPage - 1) * perPage).limit(perPage);
    return res.json({ success: true, data, total, totalPages, currentPage });
  } catch (error) {
    console.error("Get Itineraries Error:", error);
    return failure(res, 500, "Failed to fetch itineraries");
  }
};

const deleteItinerary = withItinerary(async (req, res, itinerary) => {
  const filter = { ...active, _id: itinerary._id };
  if (isLegacy(itinerary)) {
    // Preserve the existing soft-delete behavior for legacy records.
    const result = await Itinerary.collection.updateOne(filter, { $set: { isDeleted: true }, $inc: { __v: 1 } });
    if (!result.matchedCount) return failure(res, 404, "Itinerary not found");
  } else {
    const result = await Itinerary.deleteOne(filter);
    if (!result.deletedCount) return failure(res, 404, "Itinerary not found");
  }
  return res.json({ success: true, message: "Itinerary deleted successfully" });
}, "Failed to delete itinerary");

module.exports = { createItinerary, getAllItineraries, getItineraryById, updateItinerary, deleteItinerary };
