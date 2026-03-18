import mongoose from "mongoose";

const messageSchema = new mongoose.Schema({
  booking: { type: mongoose.Schema.Types.ObjectId, ref: "Booking", required: true },
  // Current chat payload fields used by frontend/routes.
  senderName: { type: String, trim: true, default: "" },
  senderId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  // Legacy fields kept optional for backward compatibility.
  sender: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  receiver: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  text: { type: String, required: true, trim: true },
}, { timestamps: true });

export default mongoose.model("Message", messageSchema);
