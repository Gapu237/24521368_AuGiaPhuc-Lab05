import mongoose from "mongoose";
import { fileURLToPath } from "node:url";
import { demoReels } from "../src/data/demoReels.js";
import { connectDatabase } from "./database.js";
import { Reel } from "./Reel.js";

export async function seedReels() {
  await Reel.init();
  return Reel.bulkWrite(demoReels.map(({ id, title, description, videoFile }) => ({
    updateOne: {
      filter: { slug: id },
      update: {
        $set: { title, description, videoFile },
        $setOnInsert: { endorsements: 0 }
      },
      upsert: true
    }
  })));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  let connected = false;
  try {
    await connectDatabase();
    connected = true;
    const result = await seedReels();
    console.log(`Seeded ${result.upsertedCount} new reels and found ${result.matchedCount} existing reels.`);
  } catch (error) {
    console.error(connected ? "Could not seed the demo reels. Check database write access." : error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}
