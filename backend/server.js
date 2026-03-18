// Load environment variables FIRST
import dotenv from "dotenv";
dotenv.config();

import dns from "dns";
dns.setServers(["8.8.8.8", "8.8.4.4", "1.1.1.1"]); // Use public DNS for reliable SRV resolution
dns.setDefaultResultOrder("ipv4first");

import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import { createServer } from "http"; // Added for Socket.io
import { Server } from "socket.io"; // Added for Socket.io

import connectDB from "./config/db.js";
import Booking from "./models/Booking.js";
import Property from "./models/Property.js";
import { startNotificationScheduler, sendBookingConfirmation } from "./services/notificationScheduler.js";
import Stripe from "stripe";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

import authRoutes from "./routes/authRoutes.js";
import propertyRoutes from "./routes/propertyRoutes.js";
import bookingRoutes from "./routes/bookingRoutes.js";
import reviewRoutes from "./routes/reviewRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import messageRoutes from "./routes/messageRoutes.js";

const app = express();
const httpServer = createServer(app); // Wrap express app

/* =====================================================
    SOCKET.IO SETUP (The Real-Time Concierge)
===================================================== */
const io = new Server(httpServer, {
  cors: {
    origin: "http://localhost:3000",
    methods: ["GET", "POST"],
    credentials: true,
  },
});

const userSocketMap = {}; // { userId: socketId }

io.on("connection", (socket) => {
  const userId = socket.handshake.query.userId;
  if (userId) userSocketMap[userId] = socket.id;

  socket.on("join_adventure", (bookingId) => {
    socket.join(bookingId);
  });

  socket.on("send_message", (data) => {
    // This sends to the specific room (Booking ID)
    // Both your Host tab and Traveler tab should be in this room
    io.to(data.bookingId).emit("receive_message", data);
  });

  socket.on("disconnect", () => {
    delete userSocketMap[userId];
  });
});

/* =====================================================
   STRIPE WEBHOOK (MUST BE BEFORE express.json())
===================================================== */
app.post(
  "/webhook",
  express.raw({ type: "application/json" }),
  async (req, res) => {
    const sig = req.headers["stripe-signature"];

    let event;

    try {
      event = stripe.webhooks.constructEvent(
        req.body,
        sig,
        process.env.STRIPE_WEBHOOK_SECRET
      );
    } catch (err) {
      console.error("Webhook signature verification failed.", err.message);
      return res.status(400).send(`Webhook Error: ${err.message}`);
    }

    // Handle successful payment
    if (event.type === "checkout.session.completed") {
      const session = event.data.object;
      const bookingId = session.metadata.bookingId;

      try {
        const booking = await Booking.findById(bookingId);
        if (booking && !booking.isPaid) {
          booking.isPaid = true;
          booking.status = "confirmed";
          
          const total = Number(booking.totalPrice || 0);
          const deposit = Number(booking.depositAmount || 0);
          const paidNow = booking.paymentPlan === "partial" ? deposit : total;
          
          booking.amountPaid = paidNow;
          booking.amountDue = Math.max(0, total - paidNow);
          
          await booking.save();

          // Send confirmation email
          try {
            const property = await Property.findById(booking.property)
              .select("title location")
              .lean();
            await sendBookingConfirmation(booking, property);
          } catch (emailErr) {
            console.warn("[notify] Booking confirmation failed:", emailErr.message);
          }
        }
      } catch (err) {
        console.error("Failed to update booking:", err.message);
      }
    }

    res.json({ received: true });
  }
);

/* =====================================================
   GLOBAL MIDDLEWARES
===================================================== */
app.use(
  cors({
    origin: "http://localhost:3000",
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE"],
  }),
);
app.use(express.json());
app.use(cookieParser());

/* =====================================================
   API ROUTES
===================================================== */
app.use("/api/auth", authRoutes);
app.use("/api/properties", propertyRoutes);
app.use("/api/bookings", bookingRoutes);
app.use("/api/reviews", reviewRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/users", userRoutes);
app.use("/api/messages", messageRoutes);

/* =====================================================
   STATIC FILES
===================================================== */
app.use("/uploads", express.static("uploads"));

/* =====================================================
   SERVER START (Using httpServer instead of app.listen)
===================================================== */
const PORT = process.env.PORT || 5005;

httpServer.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  
  // Connect to DB after server starts listening
  connectDB().then(() => {
    // Start background jobs/chat comms after DB attempt
    startNotificationScheduler();
  });
});
