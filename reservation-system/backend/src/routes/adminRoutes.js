const express = require("express");
const { getAllReservations, updateReservation } = require("../controllers/adminController");
const {
  createTable,
  updateTable,
  deleteTable,
} = require("../controllers/tableController");
const { protect, requireRole } = require("../middleware/auth");

const router = express.Router();

router.use(protect, requireRole("admin")); // every route below is admin-only

router.get("/reservations", getAllReservations);
router.patch("/reservations/:id", updateReservation);

router.post("/tables", createTable);
router.patch("/tables/:id", updateTable);
router.delete("/tables/:id", deleteTable);

module.exports = router;
