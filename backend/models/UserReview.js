import mongoose from "mongoose";

const userReviewSchema = new mongoose.Schema(
  {
    booking: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Booking",
      required: true,
    },
    reviewer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    reviewee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    revieweeRole: {
      type: String,
      enum: ["host", "guest"],
      required: true,
    },
    rating: { type: Number, min: 1, max: 5, required: true },
    comment: { type: String, trim: true, default: "" },
  },
  { timestamps: true },
);

userReviewSchema.index(
  { booking: 1, reviewer: 1, revieweeRole: 1 },
  { unique: true },
);

export default mongoose.model("UserReview", userReviewSchema);
