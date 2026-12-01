const { isObjectIdOrHexString } = require("mongoose");
const Itinerary = require("../models/Itinerary");
const { buildItinerary, uploadImages, cleanupUploads, packageFields, packageContent } = require("../utils/itineraryContent");

const active = { isDeleted: { $ne: true } };
const isLegacy = (itinerary) => Boolean(itinerary.itineraryId || itinerary.title);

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

const failure = (res, status, message) => res.status(status).json({ success: false, message });

const saveItinerary = async (req, res, previous) => {
  const uploaded = [];
  const creating = !previous;
  const body = req.body ?? {};
  try {
    if (!creating && body.__v !== undefined && body.__v !== previous.__v) {
      return failure(res, 409, "This itinerary changed. Reload it before saving again.");
    }

    const { content, originals } = buildItinerary(body, previous);
    const itinerary = new Itinerary(content);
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
      for (const field of packageFields) {
        if (!Object.hasOwn(body, field)) delete fields[field];
      }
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

    return res.status(creating ? 201 : 200).json({ success: true, data: creating ? data : { ...data, ...packageContent(data) } });
  } catch (error) {
    await cleanupUploads(uploaded);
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
  (req, res, data) => res.json({ success: true, data: { ...data, ...packageContent(data) } }),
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
