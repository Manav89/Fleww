import express from "express";
import { protect } from "../middlewares/authMiddleware.js";
import Message from "../models/Message.js";
import asyncHandler from "express-async-handler";

const router = express.Router();

// GET history for a booking
router.get("/:bookingId", protect, asyncHandler(async (req, res) => {
  const messages = await Message.find({ booking: req.params.bookingId }).sort("createdAt");
  res.json(messages);
}));

// SAVE a new message
router.post("/", protect, asyncHandler(async (req, res) => {
  const { bookingId, text, sender, senderName } = req.body;
  if (!bookingId || !text?.trim()) {
    return res.status(400).json({ message: "bookingId and text are required" });
  }

  const normalizedSenderName = senderName || sender || req.user?.name || "User";

  const newMessage = await Message.create({
    booking: bookingId,
    senderName: normalizedSenderName,
    senderId: req.user._id,
    text: text.trim(),
  });
  res.status(201).json(newMessage);
}));

export default router; // <--- THIS WAS LIKELY MISSING
