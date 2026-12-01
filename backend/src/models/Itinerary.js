const mongoose = require("mongoose");
const itineraryContent = require("./itineraryContentSchema");

const itinerarySchema = new mongoose.Schema({
  ...itineraryContent,
  totalDays: { type: Number, required: true, min: 0 },
}, { optimisticConcurrency: true });

module.exports = mongoose.model("Itinerary", itinerarySchema);
