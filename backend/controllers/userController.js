import User from "../models/User.js";
import asyncHandler from "express-async-handler";

export const toggleRole = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  if (user) {
    user.role = user.role === "host" ? "user" : "host";
    user.isHostApproved = false;
    const updatedUser = await user.save();
    res.json({
      _id: updatedUser._id,
      role: updatedUser.role,
      name: updatedUser.name,
      email: updatedUser.email,
      isHostApproved: updatedUser.isHostApproved
    });
  } else {
    res.status(404);
    throw new Error("User not found");
  }
});
