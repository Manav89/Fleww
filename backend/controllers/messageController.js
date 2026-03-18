import Message from "../models/Message.js";
import asyncHandler from "express-async-handler";

// @desc    Get all messages for a specific booking
// @route   GET /api/messages/:bookingId
export const getBookingMessages = asyncHandler(async (req, res) => {
  const messages = await Message.find({ booking: req.params.bookingId })
    .sort("createdAt"); // Oldest first for the chat flow
  res.json(messages);
});

// @desc    Save a message to the database
// @route   POST /api/messages
export const saveMessage = asyncHandler(async (req, res) => {
  const { bookingId, text, sender, senderName } = req.body;

  if (!bookingId || !text?.trim()) {
    res.status(400);
    throw new Error("bookingId and text are required");
  }

  const normalizedSenderName = senderName || sender || req.user?.name || "User";

  const newMessage = await Message.create({
    booking: bookingId,
    senderName: normalizedSenderName,
    senderId: req.user._id, // Real ID for security
    text: text.trim(),
  });

  res.status(201).json(newMessage);
});
