import express from "express";
import {
  register,
  verifyEmail,
  login,
  verifyOTP,
  getMe,
  toggleWishlist,
  requestHostRole,
} from "../controllers/authController.js";
import verifyToken from "../middlewares/verifyToken.js";
import asyncHandler from "express-async-handler";

const router = express.Router();

// ... existing imports (express, verifyToken, etc.)

// 1. Define admin/superadmin middleware locally if not imported
const isAdminOrSuper = (req, res, next) => {
  if (req.user && (req.user.role === "admin" || req.user.role === "superadmin")) {
    next();
  } else {
    res.status(403).json({ message: "Access Denied: Admin or SuperAdmin required" });
  }
};

// 2. Fix the route that was crashing
// We change the path to "/all" so it matches your frontend AdminPanel request
router.get("/all", verifyToken, isAdminOrSuper, async (req, res) => {
  try {
    const User = (await import("../models/User.js")).default; // Ensure path to User model is correct
    const users = await User.find({}).select("-password"); // Don't send passwords to frontend
    res.json(users);
  } catch (err) {
    res.status(500).json({ message: "Error fetching users" });
  }
});

router.post("/register", register);
router.post("/verify-email", verifyEmail);
router.post("/login", login);
router.get("/me", verifyToken, getMe);
router.post("/verify-otp", verifyOTP);
router.post("/wishlist", verifyToken, toggleWishlist);
router.post("/request-host", verifyToken, requestHostRole);

// Ensure this matches the logic the frontend is calling
router.put("/role", verifyToken, isAdminOrSuper, async (req, res) => {
  try {
    const { userId, role } = req.body;
    const allowedRoles = ["user", "host"];

    if (!allowedRoles.includes(role)) {
      return res.status(400).json({ message: "Invalid role. Allowed: user, host" });
    }

    // Find the user
    const User = (await import("../models/User.js")).default;
    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // Update role and keep host accounts pending until explicitly approved
    user.role = role;
    user.isHostApproved = false;

    await user.save();

    res.json({
      message: `Success: ${user.name} is now a ${role}`,
      user,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error during role update" });
  }
});

export default router;
