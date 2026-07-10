const mongoose = require("mongoose");

// Fixed set of bookable time slots. Kept simple (no real-time updates required).
const TIME_SLOTS = [
  "12:00",
  "13:00",
  "14:00",
  "18:00",
  "19:00",
  "20:00",
  "21:00",
];

const reservationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    table: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Table",
      required: true,
    },
    date: {
      // Stored as YYYY-MM-DD string to make overlap queries simple and unambiguous
      type: String,
      required: [true, "Reservation date is required"],
      match: [/^\d{4}-\d{2}-\d{2}$/, "Date must be in YYYY-MM-DD format"],
    },
    timeSlot: {
      type: String,
      required: [true, "Time slot is required"],
      enum: TIME_SLOTS,
    },
    guests: {
      type: Number,
      required: [true, "Number of guests is required"],
      min: [1, "Guests must be at least 1"],
    },
    status: {
      type: String,
      enum: ["confirmed", "cancelled"],
      default: "confirmed",
    },
  },
  { timestamps: true }
);

// Prevent duplicate active reservations for the exact same table/date/slot at the DB level.
// This is a safety net in addition to the application-level check in the controller.
reservationSchema.index(
  { table: 1, date: 1, timeSlot: 1 },
  {
    unique: true,
    partialFilterExpression: { status: "confirmed" },
  }
);

reservationSchema.statics.TIME_SLOTS = TIME_SLOTS;

module.exports = mongoose.model("Reservation", reservationSchema);
