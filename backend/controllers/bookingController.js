import asyncHandler from "express-async-handler";
import Booking from "../models/Booking.js";
import Property from "../models/Property.js";
import Review from "../models/Review.js";
import UserReview from "../models/UserReview.js";
import { sendBookingConfirmation } from "../services/notificationScheduler.js";
import Stripe from "stripe";

const COUPON_RULES = [
  { code: "FLEWW10", type: "percent", value: 10 },
  { code: "WELCOME15", type: "percent", value: 15, minTotal: 5000 },
  { code: "SAVE500", type: "amount", value: 500, minTotal: 2500 },
];

const DEPOSIT_PERCENT = 30;

const normalizeCoupon = (code = "") => code.trim().toUpperCase();

const computeDiscount = (subtotal, code) => {
  const normalized = normalizeCoupon(code);
  if (!normalized) return { code: "", amount: 0 };
  const rule = COUPON_RULES.find((c) => c.code === normalized);
  if (!rule) return { code: normalized, amount: 0 };
  if (rule.minTotal && subtotal < rule.minTotal) return { code: normalized, amount: 0 };
  let amount = 0;
  if (rule.type === "percent") {
    amount = Math.round((subtotal * rule.value) / 100);
  } else if (rule.type === "amount") {
    amount = rule.value;
  }
  if (rule.maxDiscount) amount = Math.min(amount, rule.maxDiscount);
  amount = Math.min(amount, subtotal);
  return { code: normalized, amount };
};

const roundCurrency = (value) => Math.max(0, Math.round(value));

// @desc    Get all bookings for properties (Admin sees all, Host sees theirs)
// @route   GET /api/bookings/host
export const getHostReservations = asyncHandler(async (req, res) => {
  let query = {};
  const isHost = req.user.role === "host";
  const isManager = req.user.role === "admin" || req.user.role === "superadmin";

  if (!isHost && !isManager) {
    res.status(403);
    throw new Error("Access denied: Host or admin account required.");
  }

  if (isHost && !req.user.isHostApproved) {
    res.status(403);
    throw new Error("Access denied: Host approval is pending.");
  }

  if (!isManager) {
    // We search for properties where the user is either 'host' or 'owner'
    // to prevent empty results if the model field name was changed.
    const hostProperties = await Property.find({ 
      $or: [{ host: req.user._id }, { owner: req.user._id }] 
    });
    
    if (!hostProperties || hostProperties.length === 0) {
      return res.json([]);
    }

    const propertyIds = hostProperties.map((p) => p._id);
    query = { property: { $in: propertyIds } };
  }

  const bookings = await Booking.find(query)
    .populate("property", "title location images price host")
    .populate("user", "name email image") 
    .sort("-createdAt");

  // Optional: Only show confirmed (paid) bookings to the host 
  // const confirmedBookings = bookings.filter(b => b.isPaid === true);
  // res.json(confirmedBookings);

  const bookingIds = bookings.map((booking) => booking._id);
  const hostReviewDocs = bookingIds.length
    ? await UserReview.find({
        booking: { $in: bookingIds },
        reviewer: req.user._id,
        revieweeRole: "guest",
      })
        .select("booking")
        .lean()
    : [];
  const hostReviewedSet = new Set(
    hostReviewDocs.map((review) => String(review.booking)),
  );

  const enriched = bookings.map((booking) => {
    const data = booking.toObject();
    data.reviewStatus = {
      hostReviewedGuest: hostReviewedSet.has(String(booking._id)),
    };
    return data;
  });

  res.json(enriched);
});

// @desc    Get bookings made by the logged-in user (Guest view)
// @route   GET /api/bookings/user
export const getUserBookings = asyncHandler(async (req, res) => {
  const bookings = await Booking.find({ user: req.user._id })
    .populate("property", "title location images")
    .sort("-createdAt");

  const bookingIds = bookings.map((booking) => booking._id);
  const stayReviewDocs = bookingIds.length
    ? await Review.find({
        booking: { $in: bookingIds },
        user: req.user._id,
      })
        .select("booking")
        .lean()
    : [];
  const hostReviewDocs = bookingIds.length
    ? await UserReview.find({
        booking: { $in: bookingIds },
        reviewer: req.user._id,
        revieweeRole: "host",
      })
        .select("booking")
        .lean()
    : [];

  const stayReviewedSet = new Set(
    stayReviewDocs.map((review) => String(review.booking)),
  );
  const hostReviewedSet = new Set(
    hostReviewDocs.map((review) => String(review.booking)),
  );

  const enriched = bookings.map((booking) => {
    const data = booking.toObject();
    data.reviewStatus = {
      stayReviewed: stayReviewedSet.has(String(booking._id)),
      hostReviewed: hostReviewedSet.has(String(booking._id)),
    };
    return data;
  });

  res.json(enriched);
});

// @desc    Public: Get availability ranges for properties
// @route   GET /api/bookings/availability?propertyIds=... or ?propertyId=...
export const getAvailability = asyncHandler(async (req, res) => {
  const rawIds = [req.query.propertyIds, req.query.propertyId]
    .filter(Boolean)
    .join(",");
  const propertyIds = rawIds
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean);

  if (propertyIds.length === 0) {
    return res.json({ availability: {} });
  }

  const bookings = await Booking.find({
    property: { $in: propertyIds },
    status: { $ne: "cancelled" },
  })
    .select("property checkIn checkOut status isPaid")
    .lean();

  const availability = {};
  bookings.forEach((booking) => {
    const propertyId = String(booking.property);
    if (!availability[propertyId]) availability[propertyId] = [];
    availability[propertyId].push({
      checkIn: booking.checkIn,
      checkOut: booking.checkOut,
      status: booking.status,
      isPaid: booking.isPaid,
    });
  });

  res.json({ availability });
});

// @desc    Initiate Booking & Generate OTP
export const initiateBooking = asyncHandler(async (req, res) => {
  const {
    propertyId,
    checkIn,
    checkOut,
    totalPrice,
    subtotal,
    couponCode,
    paymentPlan,
    guests,
    primaryContact,
    guestDetails,
  } = req.body;

  // 1. Basic Field Validation
  if (!propertyId || !checkIn || !checkOut || (!totalPrice && !subtotal)) {
    res.status(400);
    throw new Error("Missing booking details");
  }

  const guestCount = Number(guests);
  if (!Number.isInteger(guestCount) || guestCount < 1) {
    res.status(400);
    throw new Error("Guest count must be at least 1.");
  }

  const contactEmail = primaryContact?.email?.trim();
  const contactMobile = primaryContact?.mobile?.trim();
  if (!contactEmail || !contactMobile) {
    res.status(400);
    throw new Error("Primary guest mobile number and email are required.");
  }

  const normalizedGuestDetails = Array.isArray(guestDetails)
    ? guestDetails.map((g) => ({
        name: g?.name?.trim() || "",
        age: Number(g?.age),
        govtIdNumber: g?.govtIdNumber?.trim() || "",
      }))
    : [];

  if (normalizedGuestDetails.length !== guestCount) {
    res.status(400);
    throw new Error("Please provide details for every guest.");
  }

  const invalidGuest = normalizedGuestDetails.find(
    (g) =>
      !g.name ||
      !Number.isFinite(g.age) ||
      g.age < 0 ||
      !g.govtIdNumber,
  );

  if (invalidGuest) {
    res.status(400);
    throw new Error(
      "Each guest must include name, age and government ID number.",
    );
  }

  // 2. Auth Check (Common 500 cause)
  if (!req.user || !req.user._id) {
    res.status(401);
    throw new Error("User not authenticated");
  }

  // 3. Date Logic
  const startDate = new Date(checkIn);
  const endDate = new Date(checkOut);
  const today = new Date();
  today.setHours(0, 0, 0, 0); 

  if (startDate < today) {
    res.status(400);
    throw new Error("Check-in date cannot be in the past.");
  }

  if (endDate <= startDate) {
    res.status(400);
    throw new Error("Check-out date must be after check-in date.");
  }

  // Clean up or ignore old pending bookings that might be abandoned Stripe sessions
  // A pending session older than 15 minutes is considered abandoned
  const fifteenMinutesAgo = new Date(Date.now() - 15 * 60 * 1000);

  const overlappingBooking = await Booking.findOne({
    property: propertyId,
    status: { $in: ["confirmed", "completed", "pending"] }, 
    checkIn: { $lt: endDate },
    checkOut: { $gt: startDate },
    // If it's pending, it must be newer than 15 minutes to block dates
    $or: [
      { status: { $ne: "pending" } },
      { status: "pending", createdAt: { $gt: fifteenMinutesAgo } }
    ]
  }).lean();

  if (overlappingBooking) {
    res.status(409);
    throw new Error("Selected dates are currently unavailable or locked by another user completing checkout.");
  }

  const baseTotal = Number(subtotal ?? totalPrice);
  if (!Number.isFinite(baseTotal) || baseTotal <= 0) {
    res.status(400);
    throw new Error("Invalid total price.");
  }

  const selectedPlan = ["full", "partial"].includes(paymentPlan)
    ? paymentPlan
    : "full";
  const selectedPolicy = "moderate";

  const { code: normalizedCoupon, amount: discountAmount } = computeDiscount(
    baseTotal,
    couponCode,
  );
  const finalTotal = Math.max(0, baseTotal - discountAmount);
  const depositAmount =
    selectedPlan === "partial"
      ? roundCurrency((finalTotal * DEPOSIT_PERCENT) / 100)
      : finalTotal;

  // 4. Create Stripe Checkout Session
  try {
    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
    const booking = await Booking.create({
      user: req.user._id,
      property: propertyId,
      checkIn: startDate,
      checkOut: endDate,
      guestCount,
      primaryGuestContact: {
        mobile: contactMobile,
        email: contactEmail.toLowerCase(),
      },
      guestDetails: normalizedGuestDetails,
      cancellationPolicy: selectedPolicy,
      couponCode: discountAmount > 0 ? normalizedCoupon : "",
      discountAmount,
      subtotal: baseTotal,
      totalPrice: finalTotal,
      paymentPlan: selectedPlan,
      depositAmount,
      amountPaid: 0,
      amountDue: finalTotal,
      status: "pending", // Initially pending until webhook confirms
      isPaid: false
    });

    const propertyDetails = await Property.findById(propertyId).select("title images").lean();
    const imageUrl = propertyDetails?.images?.[0] ? 
      (propertyDetails.images[0].startsWith("http") ? propertyDetails.images[0] : `${process.env.BASE_URL || 'http://localhost:5005'}/${propertyDetails.images[0].replace(/\\/g, "/")}`) 
      : "https://via.placeholder.com/800";

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ["card"],
      line_items: [
        {
          price_data: {
            currency: "inr",
            product_data: {
              name: `Booking at ${propertyDetails?.title || "Property"}`,
              description: `Check-in: ${startDate.toLocaleDateString()} | Check-out: ${endDate.toLocaleDateString()}`,
              images: [imageUrl]
            },
            unit_amount: depositAmount * 100, // Stripe expects amount in cents/paise
          },
          quantity: 1,
        },
      ],
      mode: "payment",
      success_url: `${process.env.FRONTEND_URL || "http://localhost:3000"}/payment-success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${process.env.FRONTEND_URL || "http://localhost:3000"}/payment-cancel`,
      client_reference_id: booking._id.toString(),
      metadata: {
        bookingId: booking._id.toString()
      }
    });

    booking.stripeSessionId = session.id;
    await booking.save();

    res.status(201).json({
      message: "Stripe checkout session created",
      bookingId: booking._id,
      url: session.url,
      sessionId: session.id,
      summary: {
        totalPrice: booking.totalPrice,
        subtotal: booking.subtotal,
        discountAmount: booking.discountAmount,
        paymentPlan: booking.paymentPlan,
        depositAmount: booking.depositAmount,
        amountDue: booking.amountDue,
        cancellationPolicy: booking.cancellationPolicy,
        couponCode: booking.couponCode,
      },
    });
  } catch (error) {
    console.error("Error initiating booking or creating Stripe session:", error);
    res.status(500);
    throw new Error("Failed to initiate booking or create payment session.");
  }
});

// @desc    Cancel/Delete Booking
export const cancelBooking = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id);

  if (!booking) {
    res.status(404);
    throw new Error("Booking not found");
  }

  const property = await Property.findById(booking.property);
  const isGuest = booking.user.toString() === req.user._id.toString();
  const isHost = property?.host?.toString() === req.user._id.toString();

  if (!isGuest && !isHost && req.user.role !== "admin") {
    res.status(403);
    throw new Error("Not authorized to cancel this booking");
  }

  await booking.deleteOne();
  res.json({ message: "Booking cancelled successfully" });
});

// @desc    Admin only: Get all bookings platform-wide

export const getAllBookings = asyncHandler(async (req, res) => {
  const bookings = await Booking.find()
    .populate("property", "title host")
    .populate("user", "name email")
    .sort("-createdAt");
  res.json(bookings);
});

// @desc    Update Booking Status (Mark as Completed/Cancelled)
// @route   PATCH /api/bookings/:id/status
// @desc    Verify Stripe Session details (Fallback for webhook)
// @route   POST /api/bookings/verify-session
export const verifyStripeSession = asyncHandler(async (req, res) => {
  const { sessionId } = req.body;
  if (!sessionId) {
    res.status(400);
    throw new Error("Session ID is required");
  }

  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
  const session = await stripe.checkout.sessions.retrieve(sessionId);

  if (!session) {
    res.status(404);
    throw new Error("Session not found");
  }

  const bookingId = session.metadata.bookingId;
  const booking = await Booking.findById(bookingId);

  if (!booking) {
    res.status(404);
    throw new Error("Booking not found");
  }

  if (session.payment_status === "paid" && !booking.isPaid) {
    booking.isPaid = true;
    booking.status = "confirmed";
    
    const total = Number(booking.totalPrice || 0);
    const deposit = Number(booking.depositAmount || 0);
    const paidNow = booking.paymentPlan === "partial" ? deposit : total;
    
    booking.amountPaid = paidNow;
    booking.amountDue = Math.max(0, total - paidNow);
    
    await booking.save();
    
    try {
      const property = await Property.findById(booking.property).select("title location").lean();
      await sendBookingConfirmation(booking, property);
    } catch (err) {
      console.warn("Booking confirmation failed via fallback:", err.message);
    }
  }

  res.json({ message: "Session verified", booking });
});

// @desc    Update Booking Status (Mark as Completed/Cancelled)
// @route   PATCH /api/bookings/:id/status
export const updateBookingStatus = asyncHandler(async (req, res) => {
  const { status } = req.body; // e.g., "completed", "cancelled"
  const booking = await Booking.findById(req.params.id);

  if (!booking) {
    res.status(404);
    throw new Error("Booking not found");
  }

  // Check if user is the property host or an admin
  const property = await Property.findById(booking.property);
  if (property.host.toString() !== req.user._id.toString() && req.user.role !== "admin") {
    res.status(403);
    throw new Error("Not authorized to change status");
  }

  booking.status = status; // Make sure 'status' is in your Booking Model!
  if (status === "completed") booking.isPaid = true; 
  
  await booking.save();
  res.json({ message: `Booking marked as ${status}`, booking });
});
