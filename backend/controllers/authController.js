import User from "../models/User.js";
import jwt from "jsonwebtoken";
import asyncHandler from "../middlewares/asyncHandler.js";
import bcrypt from "bcryptjs";

// Generate JWT
const generateToken = (id) => {
  const expiresIn = process.env.JWT_EXPIRES_IN || "8h";
  return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn });
};

// REGISTER
export const register = asyncHandler(async (req, res) => {
  const { name, email, password, role } = req.body;
  const requestedRole = role === "host" ? "host" : "user";

  // 1. Check if user exists
  const exists = await User.findOne({ email });

  if (exists) {
    if (exists.isVerified) {
      res.status(400);
      throw new Error("User already exists and is already verified.");
    }
    // If user exists but isn't verified, we'll just update their OTP
    // and let the code below handle the "re-send" logic.
  }

  // 2. Generate 6-digit OTP
  const otp = Math.floor(100000 + Math.random() * 900000).toString();
  const otpExpires = Date.now() + 10 * 60 * 1000; // 10 Minutes

  if (exists && !exists.isVerified) {
    // Update existing unverified user
    exists.otp = otp;
    exists.otpExpires = otpExpires;
    if (password) exists.password = password; // update password if they changed it
    await exists.save();
  } else {
    // 3. Create New User
    await User.create({
      name,
      email,
      password,
      role: requestedRole,
      isHostApproved: false,
      otp, // Matches the 'otp' field in verifyOTP
      otpExpires,
      isVerified: false,
    });
  }

  // 4. THE "LOOK HERE" LOG - This is where you find your code!
  console.log("------------------------------------------");
  console.log(`NEW REGISTRATION: ${email}`);
  console.log(`YOUR VERIFICATION CODE IS: ${otp}`);
  console.log("------------------------------------------");

  // TODO: Once you are ready for real emails, call your sendEmail(email, otp) here

  res.status(201).json({
    message:
      "Registration successful. Please check your console for the OTP (until Email is set up).",
    email: email, // Returning email helps the frontend know who to verify
  });
});

// VERIFY EMAIL
export const verifyEmail = asyncHandler(async (req, res) => {
  const { email, otp } = req.body;

  const user = await User.findOne({ email });

  if (!user) throw new Error("User not found");

  if (
    user.verificationOTP !== otp ||
    user.verificationOTPExpires < Date.now()
  ) {
    throw new Error("Invalid or expired OTP");
  }

  user.isVerified = true;
  user.verificationOTP = undefined;
  user.verificationOTPExpires = undefined;

  await user.save();

  res.json({ message: "Email verified successfully" });
});

// LOGIN
export const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });

    if (!user) return res.status(400).json({ message: "User not found" });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(400).json({ message: "Invalid credentials" });

    // Standardize: Use { id: user._id } to match the generateToken function
    const token = generateToken(user._id);

    res.json({
      token,
      user: {
        id: user._id,
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        isHostApproved: user.isHostApproved,
        wishlist: (user.wishlist || []).map((item) => item.toString()),
      },
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Server Error" });
  }
};

// GET CURRENT USER
export const getMe = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id).select("-password");

  if (!user) {
    res.status(404);
    throw new Error("User not found");
  }

  res.status(200).json({
    _id: user._id,
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    isHostApproved: user.isHostApproved,
    wishlist: (user.wishlist || []).map((item) => item.toString()),
    isVerified: user.isVerified,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  });
});

// VERIFY OTP
export const verifyOTP = asyncHandler(async (req, res) => {
  const { email, otp } = req.body;

  const user = await User.findOne({ email });

  if (!user) {
    res.status(404);
    throw new Error("User not found");
  }

  // 1. Check if OTP matches
  if (user.otp !== otp) {
    res.status(400);
    throw new Error("Invalid OTP code");
  }

  // 2. Check if OTP is expired (Optional: if you set otpExpires in your schema)
  if (user.otpExpires && user.otpExpires < Date.now()) {
    res.status(400);
    throw new Error("OTP has expired. Please register again.");
  }

  // 3. Update user status
  user.isVerified = true;
  user.otp = undefined; // Clear OTP so it can't be used again
  user.otpExpires = undefined;

  await user.save();

  res.status(200).json({
    message: "Email verified successfully. You can now log in.",
  });
});

// TOGGLE WISHLIST
export const toggleWishlist = asyncHandler(async (req, res) => {
  const { propertyId } = req.body;
  if (!propertyId) {
    res.status(400);
    throw new Error("propertyId is required");
  }

  const user = await User.findById(req.user._id);
  const index = user.wishlist.findIndex(
    (id) => id.toString() === propertyId.toString(),
  );

  if (index > -1) {
    user.wishlist.splice(index, 1);
  } else {
    user.wishlist.push(propertyId);
  }

  await user.save();

  res.json((user.wishlist || []).map((item) => item.toString()));
});

// REQUEST HOST ROLE
export const requestHostRole = asyncHandler(async (req, res) => {
  // 1. Find user by ID from the token
  const user = await User.findById(req.user.id);

  if (!user) {
    res.status(404);
    throw new Error("User not found");
  }

  // 2. Set the 'Waiting' state
  // We change role to 'host' but keep 'isHostApproved' as FALSE
  user.role = "host";
  user.isHostApproved = false;

  await user.save();

  res.json({
    message: "Host request submitted successfully!",
    user: {
      role: user.role,
      isHostApproved: user.isHostApproved,
    },
  });
});

// ADMIN ONLY: Update any user role
export const updateUserRole = asyncHandler(async (req, res) => {
  const { userId, role } = req.body;
  const allowedRoles = ["user", "host"];

  if (!allowedRoles.includes(role)) {
    res.status(400);
    throw new Error("Invalid role. Allowed: user, host");
  }

  const user = await User.findById(userId);
  if (!user) {
    res.status(404);
    throw new Error("User not found");
  }

  // SAFETY: Prevent current Admin from removing their own privileges
  if (req.user.id === userId && role !== "admin") {
    res.status(400);
    throw new Error(
      "Action Denied: You cannot demote your own account from Admin.",
    );
  }

  // 1. Update the role
  user.role = role;

  // 2. Sync Approval Status
  // Host accounts must be explicitly approved by admin later.
  user.isHostApproved = false;

  // 3. Save and Respond
  await user.save();

  res.status(200).json({
    message: `Status updated: ${user.name} is now a ${role.toUpperCase()}`,
    user,
  });
});
