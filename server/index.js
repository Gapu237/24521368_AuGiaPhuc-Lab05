import mongoose from "mongoose";
import { listenApi } from "./app.js";
import { connectDatabase } from "./database.js";

try {
  await connectDatabase();
  const server = await listenApi();
  console.log(`Reels API listening at http://127.0.0.1:${server.address().port}`);
} catch (error) {
  console.error(error.message);
  await mongoose.disconnect();
  process.exitCode = 1;
}
