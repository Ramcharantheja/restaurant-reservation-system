const Reservation = require("../models/Reservation");
const Table = require("../models/Table");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

// Shared helper: finds a table that can seat `guests` and is free on `date`/`timeSlot`.
// Strategy: pick the smallest table that fits the party size, among tables not already booked.
// This keeps larger tables free for larger parties instead of a first-come-first-served waste.
const findAvailableTable = async (date, timeSlot, guests) => {
  const bookedTableIds = await Reservation.find({
    date,
    timeSlot,
    status: "confirmed",
  }).distinct("table");

  const candidate = await Table.findOne({
    _id: { $nin: bookedTableIds },
    capacity: { $gte: guests },
    isActive: true,
  }).sort({ capacity: 1 }); // smallest sufficient table first

  return candidate;
};

// @route POST /api/reservations
// @access Private (Customer)
const createReservation = asyncHandler(async (req, res) => {
  const { date, timeSlot, guests, tableId } = req.body;

  if (!date || !timeSlot || !guests) {
    throw new ApiError(400, "date, timeSlot, and guests are required");
  }
  if (!DATE_REGEX.test(date)) {
    throw new ApiError(400, "date must be in YYYY-MM-DD format");
  }
  if (!Reservation.TIME_SLOTS.includes(timeSlot)) {
    throw new ApiError(400, `timeSlot must be one of: ${Reservation.TIME_SLOTS.join(", ")}`);
  }
  if (guests < 1) {
    throw new ApiError(400, "guests must be at least 1");
  }

  // Disallow booking a date in the past
  const todayStr = new Date().toISOString().slice(0, 10);
  if (date < todayStr) {
    throw new ApiError(400, "Cannot create a reservation for a past date");
  }

  let table;

  if (tableId) {
    // Customer requested a specific table - validate capacity and availability explicitly
    table = await Table.findById(tableId);
    if (!table || !table.isActive) {
      throw new ApiError(404, "Selected table does not exist");
    }
    if (table.capacity < guests) {
      throw new ApiError(
        400,
        `Table ${table.tableNumber} only seats ${table.capacity} guests`
      );
    }
    const conflict = await Reservation.findOne({
      table: table._id,
      date,
      timeSlot,
      status: "confirmed",
    });
    if (conflict) {
      throw new ApiError(
        409,
        "This table is already booked for the selected date and time slot"
      );
    }
  } else {
    // No table specified - auto-assign the best-fit available table
    table = await findAvailableTable(date, timeSlot, guests);
    if (!table) {
      throw new ApiError(
        409,
        "No tables are available for the selected date, time slot, and party size"
      );
    }
  }

  try {
    const reservation = await Reservation.create({
      user: req.user._id,
      table: table._id,
      date,
      timeSlot,
      guests,
    });
    const populated = await reservation.populate("table", "tableNumber capacity");
    res.status(201).json({ success: true, reservation: populated });
  } catch (err) {
    // Race condition safety net: the unique partial index on (table, date, timeSlot)
    // catches the rare case where two requests slip past the check above simultaneously.
    if (err.code === 11000) {
      throw new ApiError(
        409,
        "This table was just booked by someone else for that slot. Please try another."
      );
    }
    throw err;
  }
});

// @route GET /api/reservations/my
// @access Private (Customer)
const getMyReservations = asyncHandler(async (req, res) => {
  const reservations = await Reservation.find({ user: req.user._id })
    .populate("table", "tableNumber capacity")
    .sort({ date: -1, timeSlot: 1 });

  res.status(200).json({ success: true, count: reservations.length, reservations });
});

// @route GET /api/reservations/availability?date=YYYY-MM-DD&guests=2
// @access Private (Customer) - lets the frontend show which tables/slots are open
const getAvailability = asyncHandler(async (req, res) => {
  const { date, guests } = req.query;
  if (!date || !DATE_REGEX.test(date)) {
    throw new ApiError(400, "A valid date (YYYY-MM-DD) query param is required");
  }
  const minGuests = guests ? parseInt(guests, 10) : 1;

  const tables = await Table.find({ isActive: true, capacity: { $gte: minGuests } }).sort({
    capacity: 1,
  });

  const reservations = await Reservation.find({ date, status: "confirmed" }).select(
    "table timeSlot"
  );

  const bookedMap = {}; // { timeSlot: Set(tableId) }
  reservations.forEach((r) => {
    if (!bookedMap[r.timeSlot]) bookedMap[r.timeSlot] = new Set();
    bookedMap[r.timeSlot].add(r.table.toString());
  });

  const availability = Reservation.TIME_SLOTS.map((slot) => ({
    timeSlot: slot,
    availableTables: tables.filter(
      (t) => !bookedMap[slot] || !bookedMap[slot].has(t._id.toString())
    ),
  }));

  res.status(200).json({ success: true, date, availability });
});

// @route DELETE /api/reservations/:id
// @access Private (Customer - own reservation only, or Admin - any reservation)
const cancelReservation = asyncHandler(async (req, res) => {
  const reservation = await Reservation.findById(req.params.id);
  if (!reservation) {
    throw new ApiError(404, "Reservation not found");
  }

  const isOwner = reservation.user.toString() === req.user._id.toString();
  const isAdmin = req.user.role === "admin";
  if (!isOwner && !isAdmin) {
    throw new ApiError(403, "You can only cancel your own reservations");
  }

  if (reservation.status === "cancelled") {
    throw new ApiError(400, "Reservation is already cancelled");
  }

  reservation.status = "cancelled";
  await reservation.save();

  res.status(200).json({ success: true, message: "Reservation cancelled", reservation });
});

module.exports = {
  createReservation,
  getMyReservations,
  getAvailability,
  cancelReservation,
};
