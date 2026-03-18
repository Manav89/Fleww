import User from "../models/User.js";
import asyncHandler from "express-async-handler";

export const getAllUsers = asyncHandler(async (req, res) => {
  const users = await User.find().select("-password");
  res.json(users);
});

export const getPendingHosts = asyncHandler(async (req, res) => {
  const users = await User.find({ role: "host", isHostApproved: false }).select("-password");
  res.json(users);
});

export const approveHost = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw new Error("User not found");
  user.isHostApproved = true;
  await user.save();
  res.json({ message: "Host approved successfully" });
});

// SUPERADMIN ONLY
export const promoteToAdmin = asyncHandler(async (req, res) => {
  if (req.user.role !== "superadmin") {
    res.status(403);
    throw new Error("Only the Boss (SuperAdmin) can promote Admins.");
  }
  const user = await User.findById(req.params.id);
  if (!user) throw new Error("User not found");
  
  user.role = "admin";
  user.isHostApproved = true; 
  await user.save();
  res.json({ message: `${user.name} promoted to Admin.` });
});

// SUPERADMIN ONLY
export const demoteUser = asyncHandler(async (req, res) => {
  if (req.user.role !== "superadmin") {
    res.status(403);
    throw new Error("Only the Boss (SuperAdmin) can demote users.");
  }
  const user = await User.findById(req.params.id);
  if (!user || user.role === 'superadmin') throw new Error("Invalid action.");

  user.role = "user";
  user.isHostApproved = false;
  await user.save();
  res.json({ message: `${user.name} demoted to User.` });
});

// SUPERADMIN ONLY
export const deleteUser = asyncHandler(async (req, res) => {
  if (req.user.role !== "superadmin") {
    res.status(403);
    throw new Error("Only the Boss (SuperAdmin) can delete users.");
  }
  const user = await User.findById(req.params.id);
  if (!user || user.role === 'superadmin') throw new Error("Invalid action.");

  await User.findByIdAndDelete(req.params.id);
  res.json({ message: "User permanently erased from the network." });
});