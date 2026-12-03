
const mongoose = require("mongoose");

const clientSchema = new mongoose.Schema(
  {
    clientId: {
      type: String,
      unique: true,
      required: true,
    },

    fullName: {
      type: String,
      required: true,
      trim: true,
    },

    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },

    mobileNumber: {
      type: String,
      required: true,
      trim: true,
    },

    alternateNumber: {
      type: String,
      default: "",
      trim: true,
    },

    address: {
      type: String,
      default: "",
      trim: true,
    },

    city: {
      type: String,
      default: "",
      trim: true,
    },

    itineraries: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: "Itinerary",
    }],

    numberOfAdults: {
      type: Number,
      required: true,
      min: 0,
    },

    numberOfChildren: {
      type: Number,
      required: true,
      min: 0,
    },

    numberOfInfants: {
      type: Number,
      required: true,
      min: 0,
    },

    assignedAgent: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    status: {
      type: String,
      enum: [
        "NEW_ENQUIRY",
        "INTERESTED",
        "QUOTED",
        "CONFIRMED",
        "CANCELLED",
      ],
      default: "NEW_ENQUIRY",
    },

    specialRequirements: {
      type: String,
      default: "",
      trim: true,
    },

    internalNotes: {
      type: String,
      default: "",
      select: false,
    },

    heroImageUrl: {
      type: String,
      select: false,
    },

    heroImageUrls: {
      type: [String],
      default: undefined,
      select: false,
    },

    isDeleted: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

const Client = mongoose.model("Client", clientSchema);

module.exports = Client;
