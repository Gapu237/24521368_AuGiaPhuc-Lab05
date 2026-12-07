import assert from "node:assert/strict";
import { test } from "node:test";
import { loadRoomMessages, sendRoomMessage } from "./chatApi.js";

test("gets a Firebase ID token for each request and posts only message text", async (t) => {
  let tokenRequests = 0;
  const user = { getIdToken: async () => `test-token-${++tokenRequests}` };
  const signal = new AbortController().signal;
  const calls = t.mock.method(globalThis, "fetch", async () => Response.json([]));
  await loadRoomMessages("general", user, signal);
  await sendRoomMessage("reels", user, "Test message");
  assert.deepEqual(calls.mock.calls.map(({ arguments: args }) => args), [
    ["/api/v2/rooms/general/messages", { signal, headers: { Authorization: "Bearer test-token-1" } }],
    ["/api/v2/rooms/reels/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer test-token-2" },
      body: JSON.stringify({ text: "Test message" })
    }]
  ]);
});
