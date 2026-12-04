import mongoose from "mongoose";
import { createServer } from "vite";
import { listenApi } from "./app.js";
import { connectDatabase } from "./database.js";
import { seedReels } from "./seed.js";
import { startTemporaryMongo } from "./temporaryMongo.js";

let mongo;
let api;
let frontend;

async function closeDemo() {
  try {
    await Promise.all([
      frontend?.close(),
      api && new Promise((resolve, reject) => {
        api.close((error) => error ? reject(error) : resolve());
      })
    ]);
  } finally {
    try {
      await mongoose.disconnect();
    } finally {
      await mongo?.stop();
    }
  }
}

try {
  console.log("Starting temporary MongoDB (the first run may download a binary).");
  mongo = await startTemporaryMongo();
  await connectDatabase(mongo.getUri("lab5_demo"));
  await seedReels();
  api = await listenApi();
  frontend = await createServer({ server: { host: "127.0.0.1" } });
  await frontend.listen();

  console.log(`Reels API listening at http://127.0.0.1:${api.address().port}`);
  console.log(`Lab 5 demo: ${new URL("/dashboard", frontend.resolvedUrls.local[0])}`);
  console.log("Press Ctrl+C to stop the demo. Endorsements reset on the next run.");

  let closing = false;
  function stopDemo() {
    if (closing) return;
    closing = true;
    closeDemo().catch((error) => {
      console.error(error.message);
      process.exitCode = 1;
    });
  }

  process.on("SIGINT", stopDemo);
  process.on("SIGTERM", stopDemo);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
  await closeDemo();
}
