const mongoose = require("mongoose");
const itineraryContent = require("./itineraryContentSchema");

const roomingSchema = new mongoose.Schema({
  checkInDate: String,
  checkOutDate: String,
  rooms: { type: Number, min: 1 },
  roomType: String,
  mealPlan: String,
  mealPlanId: { type: mongoose.Schema.Types.ObjectId, ref: "MealPlan" },
  paxCount: { type: Number, min: 1 },
}, { _id: false });

const flightSchema = new mongoose.Schema({
  airlineName: { type: String, required: true, trim: true },
  flightNumber: { type: String, required: true, trim: true },
  type: { type: String, required: true, enum: ["Flight"] },
  departureAirport: { type: String, required: true, trim: true },
  departureDate: { type: String, required: true },
  departureTime: { type: String, required: true },
  arrivalAirport: { type: String, required: true, trim: true },
  arrivalDate: { type: String, required: true },
  arrivalTime: { type: String, required: true },
});

const schema = new mongoose.Schema({
  clientId: { type: mongoose.Schema.Types.ObjectId, ref: "Client", required: true, immutable: true },
  masterItineraryId: { type: mongoose.Schema.Types.ObjectId, ref: "Itinerary", required: true, immutable: true },
  ...itineraryContent,
  startDate: Date,
  endDate: Date,
  hotelId: { type: mongoose.Schema.Types.ObjectId, ref: "Hotel" },
  hotelNights: {
    type: [new mongoose.Schema({
      date: { type: String, required: true },
      hotelId: { type: mongoose.Schema.Types.ObjectId, ref: "Hotel", required: true },
      rooming: roomingSchema,
    }, { _id: false })],
    default: undefined,
  },
  arrivalDeparture: [flightSchema],
  customPackageDetails: new mongoose.Schema({
    inclusions: String,
    exclusions: String,
    importantPoints: String,
  }, { _id: false }),
  revision: { type: Number, required: true, min: 0, default: 0 },
}, { collection: "ClientAssignedItinerary", versionKey: false });

schema.index({ clientId: 1, masterItineraryId: 1 }, { unique: true });

module.exports = mongoose.model("ClientAssignedItinerary", schema);
