import assert from "node:assert/strict";
import { once } from "node:events";
import { setTimeout as delay } from "node:timers/promises";
import { test } from "node:test";
import mongoose from "mongoose";
import { Message } from "./Message.js";
import { createApp } from "./app.js";
import { startMessageStream } from "./changeStream.js";
import { connectDatabase } from "./database.js";
import { startTemporaryMongo } from "./temporaryMongo.js";

test("temporary replica set streams each insert to its room and stops cleanly", { timeout: 30000 }, async () => {
  const mongo = await startTemporaryMongo();
  let watcher;
  let server;

  try {
    await connectDatabase(mongo.getUri("lab5_chat_integration"));
    const topology = await mongoose.connection.db.command({ hello: 1 });
    assert.ok(topology.setName);
    await Message.init();
    const { operationTime } = await mongoose.connection.db.command({ ping: 1 });
    assert.ok(operationTime);

    const broadcasts = [];
    let failures = 0;
    let attempts = 0;
    watcher = startMessageStream(async (channel, event, payload) => {
      attempts++;
      if (payload.text === "Retry broadcast" && failures === 0) throw new Error("Mock Pusher failure");
      broadcasts.push({ channel, event, payload });
    }, { startAtOperationTime: operationTime, retryMs: 10, reportError: () => failures++ });
    assert.strictEqual(startMessageStream(() => assert.fail("Duplicate watcher started")), watcher);

    server = createApp(undefined, { verifyToken: async () => ({ uid: "mock-user", name: "Mock user" }) })
      .listen(0, "127.0.0.1");
    await once(server, "listening");
    const base = `http://127.0.0.1:${server.address().port}/api/v2/rooms`;
    const headers = { Authorization: "Bearer mock-token", "Content-Type": "application/json" };

    async function send(room, text) {
      const response = await fetch(`${base}/${room}/messages`, { method: "POST", headers, body: JSON.stringify({ text }) });
      assert.equal(response.status, 201);
      return response.json();
    }

    const first = await send("general", "First message");
    await Message.updateOne({ _id: first._id }, { $set: { text: "Update only" } });
    const second = await send("reels", "Retry broadcast");
    for (let index = 0; index < 100 && broadcasts.length < 2; index++) await delay(50);
    assert.deepEqual(broadcasts, [
      { channel: "room-general", event: "chat-message", payload: first },
      { channel: "room-reels", event: "chat-message", payload: second }
    ]);
    assert.equal(attempts, 3);
    assert.equal(failures, 1);

    const history = await fetch(`${base}/reels/messages`, { headers });
    assert.equal(history.status, 200);
    assert.deepEqual(await history.json(), [second]);
    const stored = await Message.findById(second._id).lean();
    assert.equal(stored.role, "member");
    assert.ok(stored.createdAt instanceof Date && stored.updatedAt instanceof Date);

    await Promise.all([watcher.stop(), watcher.stop()]);
    await send("reels", "After shutdown");
    await delay(150);
    assert.equal(broadcasts.length, 2);
  } finally {
    if (server) await new Promise((resolve) => server.close(resolve));
    await watcher?.stop();
    await mongoose.disconnect();
    await mongo.stop();
  }
});
