const mongoose = require("mongoose");

const imageUrl = {
  type: String,
  trim: true,
  required: true,
  validate: {
    validator: (value) => /^https?:\/\//i.test(value) && URL.canParse(value),
    message: "Use a valid HTTP or HTTPS image URL",
  },
};

const itineraryDaySchema = new mongoose.Schema({
  dayNumber: { type: Number, required: true, min: 1 },
  date: Date,
  dayTitle: { type: String, trim: true, default: "" },
  description: { type: String, default: "" },
  transferType: { type: String, trim: true, default: "" },
  meal: { type: String, trim: true, default: "" },
  remarks: { type: String, default: "" },
  images: [imageUrl],
}, { _id: false });

module.exports = {
  itineraryName: { type: String, trim: true, required: true },
  destination: { type: String, trim: true, required: true },
  tourDescription: { type: String, default: "" },
  inclusions: { type: String, default: "" },
  exclusions: { type: String, default: "" },
  importantPoints: { type: String, default: "" },
  days: [itineraryDaySchema],
};
