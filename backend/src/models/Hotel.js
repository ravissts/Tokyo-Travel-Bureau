const mongoose = require("mongoose");

const hotelSchema = new mongoose.Schema(
  {
    hotelName: {
      type: String,
      required: true,
      trim: true,
    },

    address: {
      type: String,
      required: true,
      trim: true,
    },

    contactNumber: {
      type: String,
      default: "",
      trim: true,
    },

    email: {
      type: String,
      default: "",
      lowercase: true,
      trim: true,
    },

    description: {
      type: String,
      default: "",
      trim: true,
    },

    images: {
      type: [{
        type: String,
        required: true,
        trim: true,
        validate: {
          validator: (value) => /^https?:\/\//i.test(value) && URL.canParse(value),
          message: "Image URLs must be valid HTTP or HTTPS URLs",
        },
      }],
      required: true,
      castNonArrays: false,
    },

    category: {
      type: String,
      enum: ["Budget", "Standard", "Deluxe", "Luxury"],
      trim: true,
    },

    starRating: {
      type: Number,
      min: 1,
      max: 5,
      validate: {
        validator: Number.isInteger,
        message: "Star rating must be a whole number",
      },
    },

    destinationCity: {
      type: String,
      default: "",
      trim: true,
    },

    location: {
      type: String,
      trim: true,
    },

    country: {
      type: String,
      default: "",
      trim: true,
    },

    googleMapsUrl: {
      type: String,
      default: "",
      trim: true,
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

const Hotel = mongoose.model("Hotel", hotelSchema);

module.exports = Hotel;
