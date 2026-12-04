import mongoose from "mongoose";

export async function connectDatabase(uri = process.env.MONGODB_URI, options = {}) {
  if (!uri) {
    throw new Error("Set MONGODB_URI before connecting to MongoDB.");
  }

  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000, ...options });
  } catch (error) {
    throw new Error("Could not connect to MongoDB. Check that the server is running and MONGODB_URI is correct.", {
      cause: error
    });
  }
}
