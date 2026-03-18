import express from "express";
import { protect } from "../middlewares/authMiddleware.js";
import {
  createGuestReview,
  createHostReview,
  getPropertyReviews,
} from "../controllers/reviewController.js";

const router = express.Router();

router.post("/guest", protect, createGuestReview);
router.post("/host", protect, createHostReview);
router.get("/property/:id", getPropertyReviews);

export default router;
