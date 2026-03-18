import mongoose from "mongoose";

const reviewSchema = new mongoose.Schema(
  {
    property: { type: mongoose.Schema.Types.ObjectId, ref: "Property" },
    booking: { type: mongoose.Schema.Types.ObjectId, ref: "Booking" },
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    rating: { type: Number, min: 1, max: 5, required: true },
    comment: { type: String, trim: true, default: "" },
  },
  { timestamps: true }
);

reviewSchema.index({ booking: 1, user: 1 }, { unique: true });

export default mongoose.model("Review", reviewSchema);
