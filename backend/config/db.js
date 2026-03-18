import mongoose from "mongoose";

const connectDB = async () => {
  const primaryUri = process.env.MONGO_URI;
  const fallbackUri = process.env.MONGO_URI_SIMPLE;

  if (!primaryUri) {
    console.error("MONGODB is Not Connected");
    return;
  }

  // Attempt 1: Primary (SRV) URI
  try {
    await mongoose.connect(primaryUri, {
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000
    });
    console.log("MONGO_URI connected");
    return;
  } catch (error) {
    if (!fallbackUri) {
      console.error("MONGODB is Not Connected");
      return;
    }

    // Attempt 2: Fallback (Simple) URI
    try {
      await mongoose.connect(fallbackUri, {
        serverSelectionTimeoutMS: 5000,
        socketTimeoutMS: 45000
      });
      console.log("MONGO_URI_SIMPLE connected");
    } catch (fallbackError) {
      console.error("MONGODB is Not Connected");
    }
  }
};

export default connectDB;
