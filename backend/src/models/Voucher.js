const mongoose = require("mongoose");
const { richFields, maxRichTextLength } = require("../utils/voucherRichText");

const text = (maxlength) => ({ type: String, required: true, trim: true, maxlength });
const count = { type: Number, required: true, min: 0, max: 999, validate: Number.isInteger };
const guest = new mongoose.Schema({
  id: { type: Number, required: true, min: 1, validate: Number.isSafeInteger },
  fullName: text(250),
  type: { type: String, required: true, enum: ["adult", "child", "infant"] },
}, { _id: false });
const room = new mongoose.Schema({
  guestIds: { type: [Number], default: undefined },
  guestNames: { type: [String], required: true },
  adults: count,
  children: count,
  infants: count,
  category: text(250),
  mealType: text(250),
}, { _id: false });

const voucher = new mongoose.Schema({
  voucherNumber: { ...text(40), unique: true, immutable: true },
  hotelName: text(250),
  hotelAddress: text(1000),
  hotelPhone: text(160),
  hotelEmail: { type: String, trim: true, maxlength: 250, default: "" },
  bookingReference: text(250),
  leadGuest: text(250),
  adults: count,
  children: count,
  infants: count,
  checkIn: text(10),
  checkOut: text(10),
  guests: { type: [guest], default: undefined },
  rooms: { type: [room], required: true },
  ...Object.fromEntries(richFields.map((key) => [key, { type: String, maxlength: maxRichTextLength }])),
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, immutable: true },
  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
}, { timestamps: true, optimisticConcurrency: true });

voucher.index({ createdAt: -1, _id: -1 });

module.exports = mongoose.model("Voucher", voucher);
