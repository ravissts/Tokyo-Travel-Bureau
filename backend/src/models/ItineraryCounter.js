
const mongoose = require("mongoose");

const itineraryCounterSchema = new mongoose.Schema(
  {
    year: {
      type: Number,
      required: true,
    },

    sequence: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

// Unique counter for each year
itineraryCounterSchema.index(
  { year: 1 },
  { unique: true }
);

// Generate Unique Itinerary ID
itineraryCounterSchema.statics.generateItineraryId = async function () {
  const year = new Date().getFullYear();

  const counter = await this.findOneAndUpdate(
    { year },
    {
      $inc: {
        sequence: 1,
      },
    },
    {
      returnDocument: "after",
      upsert: true,
      setDefaultsOnInsert: true,
    }
  );

  const paddedNumber = String(counter.sequence).padStart(5, "0");

  return `TTB-${year}-${paddedNumber}`;
};

const ItineraryCounter = mongoose.model(
  "ItineraryCounter",
  itineraryCounterSchema
);

module.exports = ItineraryCounter;
