const mongoose = require("mongoose");

const types = ["Flight", "Transfer", "Train", "Bus", "Ferry"];
const bookingStatuses = ["PENDING", "CONFIRMED", "CANCELLED"];

const definitions = {
  Flight: {
    airlineName: "requiredText",
    flightNumber: "requiredText",
    departureAirport: "requiredText",
    arrivalAirport: "requiredText",
  },
  Transfer: {
    transferType: "transferType",
    transferDate: "requiredText",
    pickupTime: "requiredText",
    pickupLocation: "requiredText",
    dropOffLocation: "requiredText",
    vehicleType: "text",
    seatingCapacity: "integer",
    driverName: "text",
    driverContactNumber: "text",
    estimatedDistance: "amount",
    estimatedDuration: "integer",
    bookingReference: "text",
    cost: "amount",
    vehicleImage: "image",
    instructions: "text",
  },
  Service: {
    operatorName: "requiredText",
    serviceNumber: "requiredText",
    departurePoint: "requiredText",
    arrivalPoint: "requiredText",
    departureLocal: "requiredText",
    arrivalLocal: "requiredText",
    departureTimeZone: "requiredText",
    arrivalTimeZone: "requiredText",
    passengerNames: "names",
    seatClassDetails: "text",
    bookingReference: "text",
    bookingStatus: "status",
    cost: "amount",
    baggageInformation: "text",
    instructions: "text",
  },
};

const getFields = (type) => types.includes(type) ? (definitions[type] ?? definitions.Service) : undefined;

const fieldSchemas = {
  requiredText: { type: String, trim: true },
  text: { type: String, trim: true },
  names: { type: [{ type: String, trim: true, required: true }], default: undefined, castNonArrays: false },
  amount: { type: Number, min: 0, validate: Number.isFinite },
  integer: { type: Number, min: 0, validate: Number.isInteger },
  transferType: { type: String, enum: ["Pickup", "Drop-off", "Intercity"] },
  status: { type: String, enum: bookingStatuses },
  image: {
    type: String,
    trim: true,
    validate: {
      validator: (value) => !value || (/^https?:\/\//i.test(value) && URL.canParse(value)),
      message: "Vehicle image must be a valid HTTP or HTTPS URL",
    },
  },
};

const detailsSchema = new mongoose.Schema(
  {
    ...Object.fromEntries(
      Object.entries({ ...definitions.Flight, ...definitions.Transfer, ...definitions.Service })
        .map(([name, kind]) => [name, { ...fieldSchemas[kind] }])
    ),
    departureAt: Date,
    arrivalAt: Date,
    durationMinutes: { type: Number, min: 0 },
  },
  { _id: false }
);

const transportationSchema = new mongoose.Schema(
  {
    type: { type: String, enum: types, required: true },
    details: { type: detailsSchema, required: true },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true, optimisticConcurrency: true }
);

transportationSchema.statics.getFields = getFields;
transportationSchema.statics.bookingStatuses = bookingStatuses;

module.exports = mongoose.model("TransportationMaster", transportationSchema);
