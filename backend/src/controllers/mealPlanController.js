const { isObjectIdOrHexString } = require("mongoose");
const MealPlan = require("../models/MealPlan");

const editableFields = ["code", "name", "isActive"];
const defaultCodes = ["RO", "BB", "HB", "FB", "AI"];

const getMealPlanFields = (body = {}) => {
  const fields = {};

  for (const field of editableFields) {
    if (Object.hasOwn(body, field)) {
      fields[field] = body[field];
    }
  }

  return fields;
};

const validateMealPlanFields = (fields) => {
  if (Object.hasOwn(fields, "code") && (typeof fields.code !== "string" || !/^[A-Za-z0-9]+$/.test(fields.code.trim()))) {
    return "Meal plan code must contain only letters and digits";
  }

  if (Object.hasOwn(fields, "name") && (typeof fields.name !== "string" || !fields.name.trim())) {
    return "Meal plan name must be a non-empty string";
  }

  if (Object.hasOwn(fields, "isActive") && typeof fields.isActive !== "boolean") {
    return "Meal plan status must be a boolean";
  }
};

const handleSaveError = (error, res, action) => {
  if (error.code === 11000) {
    return res.status(409).json({ success: false, message: "Meal plan code already exists" });
  }

  if (error.name === "ValidationError" || error.name === "CastError") {
    return res.status(400).json({ success: false, message: error.message });
  }

  console.error(`Meal Plan ${action} Error:`, error);
  return res.status(500).json({ success: false, message: `Failed to ${action} meal plan` });
};

// Create Meal Plan
const createMealPlan = async (req, res) => {
  try {
    const fields = getMealPlanFields(req.body ?? {});
    const message = validateMealPlanFields(fields);
    if (message) {
      return res.status(400).json({ success: false, message });
    }

    const mealPlan = await MealPlan.create(fields);

    res.status(201).json({
      success: true,
      message: "Meal plan created successfully",
      mealPlan,
    });
  } catch (error) {
    return handleSaveError(error, res, "create");
  }
};

// Get Meal Plans
const getMealPlans = async (req, res) => {
  try {
    const { search, status } = req.query;
    const filter = {};

    if (status !== undefined) {
      if (status !== "active" && status !== "inactive") {
        return res.status(400).json({ success: false, message: "Status must be active or inactive" });
      }

      filter.isActive = status === "active";
    }

    if (search !== undefined && typeof search !== "string") {
      return res.status(400).json({ success: false, message: "Search must be a string" });
    }

    if (search?.trim()) {
      const pattern = { $regex: RegExp.escape(search.trim()), $options: "i" };
      filter.$or = [{ code: pattern }, { name: pattern }];
    }

    const mealPlans = await MealPlan.find(filter).sort({ code: 1 });

    res.status(200).json({ success: true, total: mealPlans.length, mealPlans });
  } catch (error) {
    console.error("Get Meal Plans Error:", error);
    res.status(500).json({ success: false, message: "Failed to fetch meal plans" });
  }
};

// Get Single Meal Plan
const getMealPlanById = async (req, res) => {
  const { id } = req.params;

  if (!isObjectIdOrHexString(id)) {
    return res.status(400).json({ success: false, message: "Invalid meal plan ID" });
  }

  try {
    const mealPlan = await MealPlan.findById(id);

    if (!mealPlan) {
      return res.status(404).json({ success: false, message: "Meal plan not found" });
    }

    res.status(200).json({ success: true, mealPlan });
  } catch (error) {
    console.error("Get Meal Plan Error:", error);
    res.status(500).json({ success: false, message: "Failed to fetch meal plan" });
  }
};

// Update Meal Plan
const updateMealPlan = async (req, res) => {
  const { id } = req.params;

  if (!isObjectIdOrHexString(id)) {
    return res.status(400).json({ success: false, message: "Invalid meal plan ID" });
  }

  try {
    const updates = getMealPlanFields(req.body ?? {});
    const message = validateMealPlanFields(updates);
    if (message) {
      return res.status(400).json({ success: false, message });
    }

    const mealPlan = await MealPlan.findById(id);

    if (!mealPlan) {
      return res.status(404).json({ success: false, message: "Meal plan not found" });
    }

    if (
      defaultCodes.includes(mealPlan.code) &&
      Object.hasOwn(updates, "code") &&
      updates.code.trim().toUpperCase() !== mealPlan.code
    ) {
      return res.status(400).json({ success: false, message: "Default meal plan codes cannot be changed" });
    }

    mealPlan.set(updates);
    await mealPlan.save();

    res.status(200).json({
      success: true,
      message: "Meal plan updated successfully",
      mealPlan,
    });
  } catch (error) {
    return handleSaveError(error, res, "update");
  }
};

module.exports = {
  createMealPlan,
  getMealPlans,
  getMealPlanById,
  updateMealPlan,
};
