const { isObjectIdOrHexString } = require("mongoose");
const PackageDetails = require("../models/PackageDetails");
const cleanRichText = require("../utils/cleanRichText");

const fields = new Set(["inclusions", "exclusions", "importantPoints"]);
const fail = (res, status, message) => res.status(status).json({ success: false, message });

const readContent = (body) => {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new SyntaxError("Package details must be an object.");
  }
  return Object.fromEntries(Object.entries(body).map(([field, value]) => {
    if (!fields.has(field)) throw new SyntaxError("Unexpected package details field.");
    if (typeof value !== "string") throw new SyntaxError(field + " must be text.");
    return [field, cleanRichText(value)];
  }));
};

const handle = (message, action) => async (req, res) => {
  if (req.params.id !== undefined && !isObjectIdOrHexString(req.params.id)) {
    return fail(res, 400, "Invalid package details ID.");
  }
  try {
    return await action(req, res);
  } catch (error) {
    if (error instanceof SyntaxError) return fail(res, 400, error.message);
    console.error(message, error);
    return fail(res, 500, message);
  }
};

const createPackageDetails = handle("Failed to create package details.", async (req, res) => {
  const data = await PackageDetails.create(readContent(req.body));
  return res.status(201).json({ success: true, data });
});

const getAllPackageDetails = handle("Failed to fetch package details.", async (req, res) => {
  const data = await PackageDetails.find().sort({ _id: -1 }).lean();
  return res.json({ success: true, data });
});

const getPackageDetailsById = handle("Failed to fetch package details.", async (req, res) => {
  const data = await PackageDetails.findById(req.params.id).lean();
  if (!data) return fail(res, 404, "Package details not found.");
  return res.json({ success: true, data });
});

const updatePackageDetails = handle("Failed to update package details.", async (req, res) => {
  const updates = readContent(req.body);
  if (!Object.keys(updates).length) return fail(res, 400, "Provide at least one field to update.");
  const data = await PackageDetails.findByIdAndUpdate(req.params.id, { $set: updates }, { returnDocument: "after" }).lean();
  if (!data) return fail(res, 404, "Package details not found.");
  return res.json({ success: true, data });
});

const deletePackageDetails = handle("Failed to delete package details.", async (req, res) => {
  const result = await PackageDetails.deleteOne({ _id: req.params.id });
  if (!result.deletedCount) return fail(res, 404, "Package details not found.");
  return res.json({ success: true, message: "Package details deleted." });
});

module.exports = { createPackageDetails, getAllPackageDetails, getPackageDetailsById, updatePackageDetails, deletePackageDetails };
