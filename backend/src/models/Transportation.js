const mongoose = require("mongoose");

const transportationSchema = new mongoose.Schema(
  {
    transportationName: {
      type: String,
      required: true,
      trim: true,
    },

    transportationType: {
      type: String,
      required: true,
      enum: [
        "Flight",
        "Train",
        "Bus",
        "Ferry",
        "Private Car",
        "Airport Pickup",
        "Airport Drop-off",
      ],
    },

    vehicleType: {
      type: String,
      required: true,
      enum: [
        "Aircraft",
        "Train",
        "Bus",
        "Ferry",
        "Sedan",
        "SUV",
        "MUV",
        "Tempo Traveller",
        "Minibus",
        "Luxury Coach",
        "Other",
      ],
    },

    seatingCapacity: {
      type: Number,
      required: true,
      min: 1,
      validate: {
        validator: Number.isInteger,
        message: "Seating capacity must be a whole number",
      },
    },

    supplierName: {
      type: String,
      default: "",
      trim: true,
    },

    supplierContact: {
      type: String,
      default: "",
      trim: true,
    },

    defaultPrice: {
      type: Number,
      required: true,
      min: 0,
    },

    vehicleImages: {
      type: [{
        type: String,
        trim: true,
        validate: {
          validator: (value) =>
            /^https?:\/\//i.test(value) && URL.canParse(value),
          message: "Image URLs must be valid HTTP or HTTPS URLs",
        },
      }],
      default: [],
      castNonArrays: false,
    },

    description: {
      type: String,
      default: "",
      trim: true,
    },

    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

const Transportation = mongoose.model(
  "Transportation",
  transportationSchema
);

module.exports = Transportation;