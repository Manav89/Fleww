import dotenv from "dotenv";
dotenv.config();
import mongoose from "mongoose";

const connectDB = async () => {
  const primaryUri = process.env.MONGO_URI;
  const fallbackUri = process.env.MONGO_URI_SIMPLE;

  console.log("Primary URI:", primaryUri?.substring(0, 20) + "...");
  console.log("Fallback URI:", fallbackUri?.substring(0, 20) + "...");

  if (!primaryUri) {
    console.error("[DB] Missing MONGO_URI in environment.");
    return;
  }

  // Attempt 1: Primary (SRV) URI
  try {
    console.log("[DB] Attempting connection with MONGO_URI...");
    const conn = await mongoose.connect(primaryUri, {
      serverSelectionTimeoutMS: 5000, 
      socketTimeoutMS: 45000
    });
    console.log(`[DB] MongoDB Connected (Primary): ${conn.connection.host}`);
    process.exit(0);
  } catch (error) {
    console.warn(`[DB] Primary connection failed: ${error.message}`);
    
    if (!fallbackUri) {
      console.error("[DB] No fallback MONGO_URI_SIMPLE provided.");
      process.exit(1);
    }

    // Attempt 2: Fallback (Simple) URI
    try {
      console.log("[DB] Attempting fallback connection with MONGO_URI_SIMPLE...");
      const conn = await mongoose.connect(fallbackUri, {
        serverSelectionTimeoutMS: 5000,
        socketTimeoutMS: 45000
      });
      console.log(`[DB] MongoDB Connected (Fallback): ${conn.connection.host}`);
      process.exit(0);
    } catch (fallbackError) {
      console.error(`[DB] Fallback connection also failed: ${fallbackError.message}`);
      process.exit(1);
    }
  }
};

connectDB();
