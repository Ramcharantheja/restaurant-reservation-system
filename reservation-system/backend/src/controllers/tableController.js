const Table = require("../models/Table");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");

// @route GET /api/tables
// @access Private (any authenticated user - customers need this to pick a table)
const getTables = asyncHandler(async (req, res) => {
  const tables = await Table.find({ isActive: true }).sort({ tableNumber: 1 });
  res.status(200).json({ success: true, count: tables.length, tables });
});

// @route POST /api/tables
// @access Private (Admin)
const createTable = asyncHandler(async (req, res) => {
  const { tableNumber, capacity } = req.body;
  if (!tableNumber || !capacity) {
    throw new ApiError(400, "tableNumber and capacity are required");
  }
  const table = await Table.create({ tableNumber, capacity });
  res.status(201).json({ success: true, table });
});

// @route PATCH /api/tables/:id
// @access Private (Admin)
const updateTable = asyncHandler(async (req, res) => {
  const table = await Table.findById(req.params.id);
  if (!table) throw new ApiError(404, "Table not found");

  const { tableNumber, capacity, isActive } = req.body;
  if (tableNumber !== undefined) table.tableNumber = tableNumber;
  if (capacity !== undefined) table.capacity = capacity;
  if (isActive !== undefined) table.isActive = isActive;

  await table.save();
  res.status(200).json({ success: true, table });
});

// @route DELETE /api/tables/:id
// @access Private (Admin)
// Soft-delete (isActive = false) so historical reservations still reference a valid table.
const deleteTable = asyncHandler(async (req, res) => {
  const table = await Table.findById(req.params.id);
  if (!table) throw new ApiError(404, "Table not found");

  table.isActive = false;
  await table.save();
  res.status(200).json({ success: true, message: "Table deactivated" });
});

module.exports = { getTables, createTable, updateTable, deleteTable };
