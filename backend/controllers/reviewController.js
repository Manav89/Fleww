import Booking from "../models/Booking.js";
import Review from "../models/Review.js";
import UserReview from "../models/UserReview.js";
import Property from "../models/Property.js";
import User from "../models/User.js";
import asyncHandler from "../middlewares/asyncHandler.js";

const parseRating = (value, label, res) => {
  const rating = Number(value);
  if (!Number.isFinite(rating) || rating < 1 || rating > 5) {
    res.status(400);
    throw new Error(`${label} must be between 1 and 5.`);
  }
  return rating;
};

const ensureCheckoutComplete = (booking, res) => {
  const checkoutTime = new Date(booking.checkOut).getTime();
  if (Number.isNaN(checkoutTime) || checkoutTime > Date.now()) {
    res.status(400);
    throw new Error("Reviews unlock after checkout.");
  }
};

const ensureConfirmedBooking = (booking, res) => {
  if (!booking.isPaid && !["confirmed", "completed"].includes(booking.status)) {
    res.status(400);
    throw new Error("Only confirmed stays can be reviewed.");
  }
};

const updatePropertyRating = async (propertyId) => {
  const [stats] = await Review.aggregate([
    { $match: { property: propertyId } },
    {
      $group: {
        _id: "$property",
        avg: { $avg: "$rating" },
        count: { $sum: 1 },
      },
    },
  ]);

  await Property.findByIdAndUpdate(propertyId, {
    rating: stats?.avg || 0,
    totalReviews: stats?.count || 0,
  });
};

const updateUserRating = async (userId, revieweeRole) => {
  const [stats] = await UserReview.aggregate([
    { $match: { reviewee: userId, revieweeRole } },
    {
      $group: {
        _id: "$reviewee",
        avg: { $avg: "$rating" },
        count: { $sum: 1 },
      },
    },
  ]);

  const update =
    revieweeRole === "host"
      ? { hostRating: stats?.avg || 0, hostReviewCount: stats?.count || 0 }
      : { guestRating: stats?.avg || 0, guestReviewCount: stats?.count || 0 };

  await User.findByIdAndUpdate(userId, update);
};

export const createGuestReview = asyncHandler(async (req, res) => {
  const { bookingId, stayRating, stayComment, hostRating, hostComment } = req.body;

  if (!bookingId) {
    res.status(400);
    throw new Error("bookingId is required.");
  }

  const booking = await Booking.findById(bookingId).populate("property", "host");
  if (!booking) {
    res.status(404);
    throw new Error("Booking not found.");
  }

  if (String(booking.user) !== String(req.user._id)) {
    res.status(403);
    throw new Error("You can only review your own stay.");
  }

  ensureConfirmedBooking(booking, res);
  ensureCheckoutComplete(booking, res);

  const parsedStayRating = parseRating(stayRating, "Stay rating", res);
  const parsedHostRating = parseRating(hostRating, "Host rating", res);

  const existingStay = await Review.findOne({
    booking: bookingId,
    user: req.user._id,
  });
  const existingHost = await UserReview.findOne({
    booking: bookingId,
    reviewer: req.user._id,
    revieweeRole: "host",
  });

  if (existingStay || existingHost) {
    res.status(400);
    throw new Error("Review already submitted for this booking.");
  }

  const propertyId = booking.property?._id;
  const hostId = booking.property?.host;

  if (!propertyId || !hostId) {
    res.status(400);
    throw new Error("Booking is missing property or host data.");
  }

  const stayReview = await Review.create({
    property: propertyId,
    booking: bookingId,
    user: req.user._id,
    rating: parsedStayRating,
    comment: stayComment || "",
  });

  const hostReview = await UserReview.create({
    booking: bookingId,
    reviewer: req.user._id,
    reviewee: hostId,
    revieweeRole: "host",
    rating: parsedHostRating,
    comment: hostComment || "",
  });

  await updatePropertyRating(propertyId);
  await updateUserRating(hostId, "host");

  res.status(201).json({ stayReview, hostReview });
});

export const createHostReview = asyncHandler(async (req, res) => {
  const { bookingId, guestRating, guestComment } = req.body;

  if (!bookingId) {
    res.status(400);
    throw new Error("bookingId is required.");
  }

  const booking = await Booking.findById(bookingId).populate("property", "host");
  if (!booking) {
    res.status(404);
    throw new Error("Booking not found.");
  }

  if (String(booking.property?.host) !== String(req.user._id)) {
    res.status(403);
    throw new Error("You can only review guests for your own listing.");
  }

  ensureConfirmedBooking(booking, res);
  ensureCheckoutComplete(booking, res);

  const parsedGuestRating = parseRating(guestRating, "Guest rating", res);

  const existingGuestReview = await UserReview.findOne({
    booking: bookingId,
    reviewer: req.user._id,
    revieweeRole: "guest",
  });

  if (existingGuestReview) {
    res.status(400);
    throw new Error("Guest review already submitted for this booking.");
  }

  const guestReview = await UserReview.create({
    booking: bookingId,
    reviewer: req.user._id,
    reviewee: booking.user,
    revieweeRole: "guest",
    rating: parsedGuestRating,
    comment: guestComment || "",
  });

  await updateUserRating(booking.user, "guest");

  res.status(201).json({ guestReview });
});

export const getPropertyReviews = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const reviews = await Review.find({ property: id })
    .populate("user", "name")
    .sort({ createdAt: -1 });
  res.json(reviews);
});
