const Reservation = require("../models/Reservation");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");

// @route GET /api/admin/reservations
// @route GET /api/admin/reservations?date=YYYY-MM-DD
// @route GET /api/admin/reservations?status=confirmed
// @access Private (Admin)
const getAllReservations = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.date) filter.date = req.query.date;
  if (req.query.status) filter.status = req.query.status;

  const reservations = await Reservation.find(filter)
    .populate("user", "name email")
    .populate("table", "tableNumber capacity")
    .sort({ date: -1, timeSlot: 1 });

  res.status(200).json({ success: true, count: reservations.length, reservations });
});

// @route PATCH /api/admin/reservations/:id
// @access Private (Admin)
// Allows an admin to update date/timeSlot/guests/table/status on any reservation.
const updateReservation = asyncHandler(async (req, res) => {
  const reservation = await Reservation.findById(req.params.id);
  if (!reservation) {
    throw new ApiError(404, "Reservation not found");
  }

  const { date, timeSlot, guests, table, status } = req.body;

  if (date) reservation.date = date;
  if (timeSlot) {
    if (!Reservation.TIME_SLOTS.includes(timeSlot)) {
      throw new ApiError(400, `timeSlot must be one of: ${Reservation.TIME_SLOTS.join(", ")}`);
    }
    reservation.timeSlot = timeSlot;
  }
  if (guests) reservation.guests = guests;
  if (table) reservation.table = table;
  if (status) {
    if (!["confirmed", "cancelled"].includes(status)) {
      throw new ApiError(400, "status must be 'confirmed' or 'cancelled'");
    }
    reservation.status = status;
  }

  // If the admin is changing date/timeSlot/table on a still-confirmed reservation,
  // check that this doesn't collide with another confirmed reservation for that table.
  if (reservation.status === "confirmed" && (date || timeSlot || table)) {
    const conflict = await Reservation.findOne({
      _id: { $ne: reservation._id },
      table: reservation.table,
      date: reservation.date,
      timeSlot: reservation.timeSlot,
      status: "confirmed",
    });
    if (conflict) {
      throw new ApiError(409, "This change conflicts with another confirmed reservation");
    }
  }

  await reservation.save();
  const populated = await reservation.populate([
    { path: "user", select: "name email" },
    { path: "table", select: "tableNumber capacity" },
  ]);

  res.status(200).json({ success: true, reservation: populated });
});

module.exports = { getAllReservations, updateReservation };
