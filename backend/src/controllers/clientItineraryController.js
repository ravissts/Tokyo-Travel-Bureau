const mongoose = require("mongoose");
const Client = require("../models/Client");
const Itinerary = require("../models/Itinerary");
const Hotel = require("../models/Hotel");
const MealPlan = require("../models/MealPlan");
const ClientAssignedItinerary = require("../models/ClientAssignedItinerary");
const { buildItinerary, uploadImages, cleanupUploads, packageFields, packageContent, calendarDate } = require("../utils/itineraryContent");

const problem = (status, message) => Object.assign(new Error(message), { status });
const copyFields = ["itineraryName", "destination", "tourDescription", "days", ...packageFields];
const pickContent = (content) => Object.fromEntries(copyFields.map((field) => [field, content[field]]));

const snapshot = (master) => pickContent(buildItinerary({}, master).content);

const withAssignmentTransaction = async (action) => {
  await ClientAssignedItinerary.init();
  return mongoose.connection.transaction(action);
};

const assignmentSummaries = async (clients) => {
  const clientIds = clients.map(({ _id }) => _id);
  const legacyIds = clients.flatMap(({ itineraries }) => itineraries ?? []);
  const [copies, masters] = await Promise.all([
    ClientAssignedItinerary.find({ clientId: { $in: clientIds } }).select("clientId masterItineraryId itineraryName").sort({ _id: 1 }).lean(),
    legacyIds.length ? Itinerary.find({ _id: { $in: legacyIds } }).select("itineraryName title").lean() : [],
  ]);
  const legacyNames = new Map(masters.map((master) => [String(master._id), master.itineraryName || master.title || "Untitled itinerary"]));
  const copiesByClient = new Map();
  for (const copy of copies) {
    const clientId = String(copy.clientId);
    if (!copiesByClient.has(clientId)) copiesByClient.set(clientId, new Map());
    copiesByClient.get(clientId).set(String(copy.masterItineraryId), {
      _id: copy._id,
      assignmentId: copy._id,
      masterItineraryId: copy.masterItineraryId,
      itineraryName: copy.itineraryName,
    });
  }
  return clients.map((client) => {
    const summaries = new Map(copiesByClient.get(String(client._id)));
    for (const id of client.itineraries ?? []) {
      const key = String(id);
      if (summaries.has(key)) continue;
      summaries.set(key, { _id: id, masterItineraryId: id, itineraryName: legacyNames.get(key) || "Unavailable itinerary", unavailable: !legacyNames.has(key) });
    }
    return { ...client.toObject(), itineraries: [...summaries.values()] };
  });
};

const applyAssignments = async (client, add, remove, session, { preserveExisting = false, requireLegacy = false } = {}) => {
  const clientId = client._id;
  const attached = new Set(client.itineraries.map(String));
  const retired = [...remove];
  for (const masterItineraryId of add) {
    const legacy = attached.has(masterItineraryId);
    if (requireLegacy && !legacy) continue;
    const filter = { clientId, masterItineraryId };
    const existing = await ClientAssignedItinerary.exists(filter).session(session);
    if (existing && !preserveExisting) throw problem(409, "This itinerary is already assigned to the client.");
    if (!existing) {
      const master = await Itinerary.findOne({ _id: masterItineraryId, ...(legacy ? {} : { isDeleted: { $ne: true } }) }).session(session).lean();
      if (!master) throw problem(404, "One or more selected itineraries are no longer available.");
      const copy = new ClientAssignedItinerary({ ...snapshot(master), ...filter });
      await copy.save({ session });
    }
    retired.push(masterItineraryId);
  }
  if (remove.length) {
    await ClientAssignedItinerary.deleteMany({ clientId, masterItineraryId: { $in: remove } }, { session });
  }
  if (retired.length) {
    await Client.updateOne({ _id: clientId, isDeleted: false }, { $pull: { itineraries: { $in: retired } }, $inc: { __v: 1 } }, { session });
  }
};

const copyResponse = (copy) => ({
  ...copy,
  ...packageContent(copy),
  totalDays: copy.days.length,
  arrivalDeparture: copy.arrivalDeparture ?? [],
  hotelNights: copy.hotelNights?.map((night) => {
    if (!night.rooming) return night;
    const { checkInTime, checkOutTime, adults, children, infants, childrenAge, ...rooming } = night.rooming;
    return { ...night, rooming };
  }),
});

const itineraryRange = (body, copy, days) => {
  const start = Object.hasOwn(body, "startDate") ? body.startDate : copy.startDate;
  const end = Object.hasOwn(body, "endDate") ? body.endDate : copy.endDate;
  if ((start == null || start === "") && (end == null || end === "")) return {};
  if (!start || !end) throw problem(400, "Enter both the start and end dates.");

  const startTime = calendarDate(start, "Start date");
  const endTime = calendarDate(end, "End date");
  const dayMs = 86_400_000;
  if (endTime < startTime) throw problem(400, "End date cannot be earlier than start date.");
  if (days.length !== (endTime - startTime) / dayMs + 1 ||
      days.some((day, index) => day.date?.getTime() !== startTime + index * dayMs)) {
    throw problem(400, "Itinerary days must match the selected date range.");
  }
  return { startDate: new Date(startTime), endDate: new Date(endTime) };
};

const validateRooming = (rooming, range, date) => {
  if (rooming === undefined) return undefined;
  if (!rooming || typeof rooming !== "object" || Array.isArray(rooming)) throw problem(400, "Invalid rooming details.");
  const { checkInDate, checkOutDate } = rooming;
  const datePattern = /^\d{4}-\d{2}-\d{2}$/;
  if (![checkInDate, checkOutDate].every((value) => typeof value === "string" && datePattern.test(value))) {
    throw problem(400, "Enter check-in and check-out dates for the hotel assigned on " + date + ".");
  }
  const checkIn = calendarDate(checkInDate, "Check-in date");
  const checkOut = calendarDate(checkOutDate, "Check-out date");
  if (checkOut <= checkIn) throw problem(400, "Check-out must be later than check-in for the hotel assigned on " + date + ".");
  if (checkIn < range.startDate.getTime() || checkOut > range.endDate.getTime()) {
    throw problem(400, "Stay dates for the hotel assigned on " + date + " must be within the itinerary dates.");
  }
  const details = { checkInDate, checkOutDate };
  for (const field of ["roomType", "mealPlan"]) {
    const value = rooming[field];
    if (value === undefined || value === "") continue;
    if (typeof value !== "string") throw problem(400, "Invalid rooming details.");
    details[field] = value.trim();
  }
  for (const field of ["rooms", "paxCount"]) {
    const value = rooming[field];
    if (value === undefined) continue;
    if (!Number.isSafeInteger(value) || value < 1) throw problem(400, "Rooms and PAX must be whole numbers of at least 1.");
    details[field] = value;
  }
  if (rooming.mealPlanId !== undefined && rooming.mealPlanId !== "") {
    const { mealPlanId } = rooming;
    if (!mongoose.isObjectIdOrHexString(mealPlanId)) throw problem(400, "Invalid hotel meal plan ID.");
    details.mealPlanId = String(mealPlanId).toLowerCase();
    delete details.mealPlan;
  }
  return details;
};

const updateHotelNights = async (body, copy, range) => {
  const existing = copy.hotelNights ?? [];
  const inRange = ({ date }) => {
    const time = calendarDate(date, "Hotel night");
    return time >= range.startDate?.getTime() && time < range.endDate?.getTime();
  };
  if (!Object.hasOwn(body, "hotelNights")) {
    const remaining = existing.filter(inRange);
    remaining.forEach(({ rooming, date }) => validateRooming(rooming, range, date));
    return remaining.length === existing.length ? {} : { hotelNights: remaining };
  }

  const nights = typeof body.hotelNights === "string" ? JSON.parse(body.hotelNights) : body.hotelNights;
  if (!Array.isArray(nights)) throw problem(400, "Hotel nights must be an array.");
  const previous = new Map(existing.map((night) => [night.date, night]));
  const dates = new Set();
  const changedHotels = new Set();
  const changedMeals = new Set();
  const hotelNights = nights.map((night) => {
    const { date, hotelId } = night ?? {};
    if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !inRange({ date }) || dates.has(date)) {
      throw problem(400, "Assign at most one hotel per night within the itinerary dates.");
    }
    if (typeof hotelId !== "string" || !mongoose.isObjectIdOrHexString(hotelId)) throw problem(400, "Invalid hotel ID.");
    dates.add(date);
    const id = hotelId.toLowerCase();
    const prior = previous.get(date);
    const sameHotel = String(prior?.hotelId) === id;
    if (!sameHotel && String(copy.hotelId) !== id) changedHotels.add(id);
    const rooming = validateRooming(Object.hasOwn(night, "rooming") ? night.rooming : sameHotel ? prior.rooming : undefined, range, date);
    if (rooming?.mealPlan && (!sameHotel || rooming.mealPlan !== prior.rooming?.mealPlan)) {
      throw problem(400, "Select a meal plan from the Meal Master.");
    }
    if (rooming?.mealPlanId && (!sameHotel || rooming.mealPlanId !== String(prior.rooming?.mealPlanId))) {
      changedMeals.add(rooming.mealPlanId);
    }
    return { date, hotelId: id, ...(rooming ? { rooming } : {}) };
  });
  if (changedHotels.size && await Hotel.countDocuments({ _id: { $in: [...changedHotels] }, isDeleted: false }) !== changedHotels.size) {
    throw problem(404, "One or more hotels are no longer available.");
  }
  if (changedMeals.size && await MealPlan.countDocuments({ _id: { $in: [...changedMeals] }, isActive: true }) !== changedMeals.size) {
    throw problem(404, "One or more meal plans are no longer available.");
  }
  return { hotelNights, hotelId: null };
};

const withCopy = (handler) => async (req, res) => {
  const { id: clientId, assignmentId } = req.params;
  if (![clientId, assignmentId].every(mongoose.isObjectIdOrHexString)) {
    return res.status(400).json({ success: false, message: "Invalid client or assigned itinerary ID." });
  }
  const filter = { _id: assignmentId, clientId };
  try {
    const [client, copy] = await Promise.all([Client.exists({ _id: clientId, isDeleted: false }), ClientAssignedItinerary.findOne(filter).lean()]);
    if (!client || !copy) throw problem(404, "Assigned itinerary not found.");
    return await handler(req, res, copy, filter);
  } catch (error) {
    const status = error.status || (error instanceof SyntaxError || error.name === "ValidationError" ? 400 : 500);
    if (status === 500) console.error("Client Itinerary Error:", error);
    return res.status(status).json({ success: false, message: status === 500 ? "Unable to process the assigned itinerary." : error.message });
  }
};

const getClientItinerary = withCopy((req, res, copy) =>
  res.json({ success: true, data: req.query?.view === "complete" ? copy : copyResponse(copy) }));

const flightFields = ["airlineName", "flightNumber", "departureAirport", "departureDate", "departureTime",
  "arrivalAirport", "arrivalDate", "arrivalTime"];

const readFlights = (value, copy) => {
  const flights = typeof value === "string" ? JSON.parse(value) : value;
  if (!Array.isArray(flights)) throw problem(400, "Arrival and departure must be a list of flights.");
  const existingIds = new Set((copy.arrivalDeparture ?? []).map(({ _id }) => String(_id)));
  return flights.map((flight, index) => {
    if (!flight || flight.type !== "Flight" ||
        !flightFields.every((field) => typeof flight[field] === "string" && flight[field].trim())) {
      throw problem(400, "Complete all fields for flight " + (index + 1) + ".");
    }
    const entry = Object.fromEntries(flightFields.map((field) => [field, flight[field].trim()]));
    for (const leg of ["departure", "arrival"]) {
      const date = entry[leg + "Date"];
      const time = entry[leg + "Time"];
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time)) {
        throw problem(400, "Enter valid dates and times for flight " + (index + 1) + ".");
      }
      calendarDate(date, leg + " date");
    }
    if (entry.arrivalDate + entry.arrivalTime < entry.departureDate + entry.departureTime) {
      throw problem(400, "Arrival date and time cannot be earlier than departure for flight " + (index + 1) + ".");
    }
    if (Object.hasOwn(flight, "_id") && !existingIds.delete(flight._id)) {
      throw problem(400, "Invalid or duplicate flight ID for this assigned itinerary.");
    }
    return { ...entry, type: "Flight", _id: flight._id ?? new mongoose.Types.ObjectId() };
  });
};

const saveCopy = async (res, filter, copy, update) => {
  const updated = await ClientAssignedItinerary.findOneAndUpdate(
    { ...filter, revision: copy.revision },
    { ...update, $inc: { revision: 1 } },
    { returnDocument: "after", runValidators: true }
  ).lean();
  if (!updated) throw problem(409, "This assigned itinerary changed. Reload it before saving again.");
  return res.json({ success: true, data: copyResponse(updated) });
};

const updateClientItinerary = withCopy(async (req, res, copy, filter) => {
  const body = req.body ?? {};
  if (!Number.isSafeInteger(body.revision) || body.revision < 0) throw problem(400, "A valid revision is required.");
  if (body.revision !== copy.revision) throw problem(409, "This assigned itinerary changed. Reload it before saving again.");
  const flights = Object.hasOwn(body, "arrivalDeparture")
    ? { arrivalDeparture: readFlights(body.arrivalDeparture, copy) } : {};
  const sectionUpdates = { ...flights };
  if (Object.hasOwn(body, "customPackageDetails")) {
    const details = body.customPackageDetails;
    if (!details || typeof details !== "object" || Array.isArray(details) ||
        Object.keys(details).length !== packageFields.length ||
        !packageFields.every((field) => typeof details[field] === "string")) {
      throw problem(400, "Provide inclusions, exclusions, and important points as text.");
    }
    sectionUpdates.customPackageDetails = packageContent(details);
  }
  if (Object.keys(sectionUpdates).length &&
      Object.keys(body).every((key) => key === "revision" || Object.hasOwn(sectionUpdates, key)) && !req.files?.length) {
    return saveCopy(res, filter, copy, { $set: sectionUpdates });
  }
  const content = pickContent(buildItinerary(body, copy).content);
  const range = itineraryRange(body, copy, content.days);
  const accommodation = await updateHotelNights(body, copy, range);
  if (!Object.hasOwn(body, "hotelNights") && Object.hasOwn(body, "hotelId")) {
    const { hotelId } = body;
    if (hotelId === "" || hotelId === null) {
      accommodation.hotelId = null;
    } else {
      if (!mongoose.isObjectIdOrHexString(hotelId)) throw problem(400, "Invalid hotel ID.");
      if (!await Hotel.exists({ _id: hotelId, isDeleted: false })) throw problem(404, "Hotel is no longer available.");
      accommodation.hotelId = hotelId;
    }
  }
  const draft = new ClientAssignedItinerary({ ...copy, ...content, ...range, ...accommodation });
  await draft.validate();
  const uploaded = [];
  try {
    await uploadImages(req.files ?? [], draft, uploaded);
    const fields = pickContent(draft.toObject());
    for (const field of packageFields) {
      if (!Object.hasOwn(body, field)) delete fields[field];
    }
    return await saveCopy(res, filter, copy, {
      $set: { ...fields, ...range, ...accommodation, ...sectionUpdates },
      ...(range.startDate || (!copy.startDate && !copy.endDate) ? {} : { $unset: { startDate: 1, endDate: 1 } }),
    });
  } catch (error) {
    await cleanupUploads(uploaded);
    throw error;
  }
});

module.exports = { getClientItinerary, updateClientItinerary, assignmentSummaries, withAssignmentTransaction, applyAssignments, snapshot };
