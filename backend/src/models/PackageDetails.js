const mongoose = require("mongoose");

const packageDetailsSchema = new mongoose.Schema({
  inclusions: { type: String, default: "" },
  exclusions: { type: String, default: "" },
  importantPoints: { type: String, default: "" },
}, { versionKey: false });

module.exports = mongoose.model("PackageDetails", packageDetailsSchema);
