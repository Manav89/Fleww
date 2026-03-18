import mongoose from "mongoose";

const bookingSchema = new mongoose.Schema(
  {
    property: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Property",
      required: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    checkIn: { type: Date, required: true },
    checkOut: { type: Date, required: true },
    guestCount: { type: Number, default: 1, min: 1 },
    primaryGuestContact: {
      mobile: { type: String, trim: true },
      email: { type: String, trim: true, lowercase: true },
    },
    guestDetails: [
      {
        name: { type: String, trim: true },
        age: { type: Number, min: 0 },
        govtIdNumber: { type: String, trim: true },
      },
    ],
    cancellationPolicy: {
      type: String,
      enum: ["moderate"],
      default: "moderate",
    },
    couponCode: { type: String, trim: true, uppercase: true },
    discountAmount: { type: Number, default: 0, min: 0 },
    subtotal: { type: Number, default: 0, min: 0 },
    totalPrice: { type: Number, required: true },
    paymentPlan: {
      type: String,
      enum: ["full", "partial"],
      default: "full",
    },
    depositAmount: { type: Number, default: 0, min: 0 },
    amountPaid: { type: Number, default: 0, min: 0 },
    amountDue: { type: Number, default: 0, min: 0 },
    status: {
      type: String,
      enum: ["pending", "confirmed", "completed", "cancelled"],
      default: "pending",
    },
    // Added this to match your controller's logic
    // paymentStatus: {
    //   type: String,
    //   enum: ["unpaid", "paid"],
    //   default: "unpaid",
    // },
    isPaid: { type: Boolean, default: false },
    stripeSessionId: { type: String, trim: true },
    otp: { type: String },
    otpExpires: { type: Date },
    notificationStatus: {
      confirmationSentAt: { type: Date },
      reminder48hSentAt: { type: Date },
      reminder24hSentAt: { type: Date },
      checkInSentAt: { type: Date },
    },
  },
  { timestamps: true },
);

export default mongoose.model("Booking", bookingSchema);
