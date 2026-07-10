const express = require("express");
const {
  createReservation,
  getMyReservations,
  getAvailability,
  cancelReservation,
} = require("../controllers/reservationController");
const { protect, requireRole } = require("../middleware/auth");

const router = express.Router();

router.use(protect); // every reservation route requires authentication

router.get("/availability", getAvailability);
router.post("/", requireRole("customer"), createReservation);
router.get("/my", requireRole("customer"), getMyReservations);
router.delete("/:id", cancelReservation); // ownership/admin check happens in controller

module.exports = router;
