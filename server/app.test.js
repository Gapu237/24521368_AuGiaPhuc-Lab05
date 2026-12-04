import assert from "node:assert/strict";
import { once } from "node:events";
import { test } from "node:test";
import { createApp } from "./app.js";

const reelId = "0123456789abcdef01234567";
const unknownId = "abcdef0123456789abcdef01";

async function serve(t, model) {
  const server = createApp(model).listen(0, "127.0.0.1");
  t.after(() => new Promise((resolve, reject) => {
    server.close((error) => error ? reject(error) : resolve());
  }));
  await once(server, "listening");
  return `http://127.0.0.1:${server.address().port}`;
}

test("GET /api/reels returns the list without allowing stale cached counts", async (t) => {
  const records = [{ _id: reelId, slug: "demo-orbit", endorsements: 3 }];
  const server = await serve(t, {
    find(filter) {
      assert.deepEqual(filter, {});
      return {
        sort(order) {
          assert.deepEqual(order, { slug: 1 });
          return { lean: async () => records };
        }
      };
    }
  });

  const response = await fetch(`${server}/api/reels`);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.deepEqual(await response.json(), records);
});

test("PATCH passes the required atomic update and returns the full updated reel", async (t) => {
  const updatedReel = { _id: reelId, slug: "demo-orbit", title: "Orbit", endorsements: 12 };
  const server = await serve(t, {
    async findByIdAndUpdate(id, update, options) {
      assert.equal(id, reelId);
      assert.deepEqual(update, { $inc: { endorsements: 1 } });
      assert.deepEqual(options, { new: true, runValidators: true });
      return updatedReel;
    }
  });

  const response = await fetch(`${server}/api/v2/reels/${reelId}/endorse`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ endorsements: 900 })
  });
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), updatedReel);
});

test("obsolete routes and HTTP methods cannot endorse a reel", async (t) => {
  const server = await serve(t, {});

  for (const [path, method] of [
    [`/api/reels/${reelId}/endorse`, "POST"],
    [`/api/reels/${reelId}/endorse`, "PATCH"],
    [`/api/v2/reels/${reelId}/endorse`, "POST"]
  ]) {
    const response = await fetch(server + path, { method });
    assert.equal(response.status, 404);
    await response.json();
  }
});

test("malformed IDs return 400 without querying the model", async (t) => {
  const server = await serve(t, {});

  for (const id of ["invalid-id", "%FF"]) {
    const response = await fetch(`${server}/api/v2/reels/${id}/endorse`, { method: "PATCH" });
    assert.equal(response.status, 400);
    assert.deepEqual(await response.json(), { error: "Invalid reel ID." });
  }
});

test("a valid but missing reel returns 404", async (t) => {
  const server = await serve(t, {
    async findByIdAndUpdate(id) {
      assert.equal(id, unknownId);
      return null;
    }
  });

  const response = await fetch(`${server}/api/v2/reels/${unknownId}/endorse`, { method: "PATCH" });
  assert.equal(response.status, 404);
  assert.deepEqual(await response.json(), { error: "Reel not found." });
});

test("failed database requests return 503 with safe JSON on both endpoints", async (t) => {
  const failure = async () => { throw new Error("Database connection detail"); };
  const failingQuery = () => ({ lean: failure });
  const server = await serve(t, {
    find: () => ({ sort: failingQuery }),
    findByIdAndUpdate: failure
  });

  for (const [path, method] of [["/api/reels", "GET"], [`/api/v2/reels/${reelId}/endorse`, "PATCH"]]) {
    const response = await fetch(server + path, { method });
    assert.equal(response.status, 503);
    assert.deepEqual(await response.json(), { error: "Reel data is temporarily unavailable." });
  }
});
