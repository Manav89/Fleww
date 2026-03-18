import mongoose from "mongoose";

const propertySchema = new mongoose.Schema(
  {
    // Linked the host reference (the person who owns the listing)
    host: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    title: {
      type: String,
      required: true,
    },
    location: {
      type: String,
      required: true,
    },
    addressLine1: {
      type: String,
      trim: true,
    },
    addressLine2: {
      type: String,
      trim: true,
    },
    city: {
      type: String,
      trim: true,
    },
    state: {
      type: String,
      trim: true,
    },
    pincode: {
      type: String,
      trim: true,
    },
    description: {
      type: String,
    },
    price: {
      type: Number,
      required: true,
    },
    propertyType: {
      type: String,
      trim: true,
      lowercase: true,
      default: "apartment",
      enum: [
        "apartment",
        "house",
        "villa",
        "cabin",
        "hotel",
        "resort",
        "homestay",
        "other",
      ],
    },
    maxGuests: {
      type: Number,
      min: 1,
      default: 1,
    },
    amenities: {
      type: [String],
      default: [],
    },
    coordinates: {
      lat: { type: Number, min: -90, max: 90 },
      lng: { type: Number, min: -180, max: 180 },
    },
    // Array of strings (URLs or file paths)
    images: [String],
    rating: { type: Number, default: 0 },
    totalReviews: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export default mongoose.model("Property", propertySchema);
