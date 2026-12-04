import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { test } from "node:test";
import mongoose from "mongoose";
import { createApp } from "./app.js";
import { connectDatabase } from "./database.js";
import { seedReels } from "./seed.js";
import { startTemporaryMongo } from "./temporaryMongo.js";

const uri = process.env.MONGODB_TEST_URI;

async function withServer(run) {
  const server = createApp().listen(0, "127.0.0.1");
  await once(server, "listening");
  try {
    return await run(`http://127.0.0.1:${server.address().port}`);
  } finally {
    await new Promise((resolve, reject) => {
      server.close((error) => error ? reject(error) : resolve());
    });
  }
}

async function readReels(url) {
  const response = await fetch(`${url}/api/reels`);
  assert.equal(response.status, 200);
  return response.json();
}

test("MongoDB stores concurrent endorsements across API restarts and reseeding", async () => {
  const mongo = uri ? null : await startTemporaryMongo();
  const databaseUri = uri ?? mongo.getUri();
  const dbName = `lab5_test_${randomUUID().replaceAll("-", "")}`;

  try {
    await connectDatabase(databaseUri, { dbName });
    assert.equal((await seedReels()).upsertedCount, 3);
    await withServer(async (url) => {
      const reels = await readReels(url);
      assert.equal(reels.length, 3);
      const reel = reels.find(({ slug }) => slug === "demo-orbit");
      assert.equal(reel.endorsements, 0);

      const counts = await Promise.all(Array.from({ length: 10 }, async () => {
        const response = await fetch(`${url}/api/v2/reels/${reel._id}/endorse`, { method: "PATCH" });
        assert.equal(response.status, 200);
        const updatedReel = await response.json();
        assert.deepEqual(updatedReel, { ...reel, endorsements: updatedReel.endorsements });
        return updatedReel.endorsements;
      }));
      assert.deepEqual(counts.sort((a, b) => a - b), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    });

    await mongoose.disconnect();
    await connectDatabase(databaseUri, { dbName });
    await withServer(async (url) => {
      assert.equal((await seedReels()).upsertedCount, 0);
      const reels = await readReels(url);
      assert.equal(reels.length, 3);
      assert.equal(reels.find(({ slug }) => slug === "demo-orbit").endorsements, 10);
    });
  } finally {
    try {
      if (mongoose.connection.readyState === 1) await mongoose.connection.dropDatabase();
    } finally {
      try {
        await mongoose.disconnect();
      } finally {
        await mongo?.stop();
      }
    }
  }
});
