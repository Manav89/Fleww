import express from "express";
const router = express.Router();
import {
  initiateBooking,
  verifyStripeSession,
  getUserBookings,
  getHostReservations, // Make sure this is imported
  cancelBooking,
  getAllBookings,
  getAvailability
} from "../controllers/bookingController.js";
import { protect, admin } from "../middlewares/authMiddleware.js";

// IMPORTANT: Put /host and /user BEFORE /:id so Express doesn't think "host" is an ID
router.get("/availability", getAvailability);
router.get("/host", protect, getHostReservations); 
router.get("/user", protect, getUserBookings);
router.get("/all", protect, admin, getAllBookings);
router.get("/reservations", protect, getHostReservations);

router.post("/initiate", protect, initiateBooking);
router.post("/verify-session", protect, verifyStripeSession);
router.delete("/:id", protect, cancelBooking);

export default router;
