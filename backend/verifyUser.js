import mongoose from "mongoose";
import User from "./models/User.js"; // Adjust path if needed
import dotenv from "dotenv";

dotenv.config();

const verifyAll = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    const result = await User.updateMany(
      {}, 
      { $set: { isVerified: true } }
    );
    console.log(`Boom! ${result.modifiedCount} users are now verified.`);
    process.exit();
  } catch (error) {
    console.error(error);
    process.exit(1);
  }
};

verifyAll();