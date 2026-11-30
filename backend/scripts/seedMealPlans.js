const dotenv = require("dotenv");
dotenv.config();

const mongoose = require("mongoose");
const connectDB = require("../src/config/db");
const MealPlan = require("../src/models/MealPlan");

const defaultMealPlans = [
  { code: "RO", name: "Room Only" },
  { code: "BB", name: "Bed & Breakfast" },
  { code: "HB", name: "Half Board" },
  { code: "FB", name: "Full Board" },
  { code: "AI", name: "All Inclusive" },
];

const seedMealPlans = async () => {
  try {
    await connectDB();
    await MealPlan.createIndexes();

    for (const { code, name } of defaultMealPlans) {
      try {
        await MealPlan.updateOne(
          { code },
          { $setOnInsert: { code, name, isActive: true, createdAt: new Date(), updatedAt: new Date() } },
          { upsert: true, runValidators: true, timestamps: false }
        );
      } catch (error) {
        if (error.code !== 11000 || !(await MealPlan.exists({ code }))) {
          throw error;
        }
      }
    }

    console.log("Default meal plans initialized successfully");
  } catch (error) {
    console.log("Meal plan initialization failed:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.connection.close();
  }
};

seedMealPlans();
