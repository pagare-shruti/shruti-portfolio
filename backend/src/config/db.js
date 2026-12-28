import mongoose from "mongoose";

mongoose.connection.on("error", () => {
  console.error("MongoDB connection error.");
});

mongoose.connection.on("disconnected", () => {
  console.error("MongoDB connection disconnected.");
});

async function connectDB() {
  const uri = process.env.MONGODB_URI?.trim();
  if (!uri) {
    throw new Error("MONGODB_URI is not configured.");
  }

  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
    console.info("MongoDB connection established.");
  } catch (error) {
    throw new Error(
      "MongoDB connection failed. Check MONGODB_URI and ensure the server is reachable.",
      { cause: error },
    );
  }
}

export default connectDB;
