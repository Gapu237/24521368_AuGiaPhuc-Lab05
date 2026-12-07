import assert from "node:assert/strict";
import { test } from "node:test";
import { addRoomMessage, demoChatMessages } from "./chatMessages.js";

test("message IDs stay stable across updates and deduplicate within each room", () => {
  const message = { id: "event-01", author: "Guest", text: "First message" };
  const first = addRoomMessage({}, "general", message);
  const second = addRoomMessage(first, "general", { ...message, id: "event-02", text: "Second message" });

  assert.deepEqual(second.general.map(({ id }) => id), ["event-01", "event-02"]);
  assert.strictEqual(second.general[0], first.general[0]);
  assert.strictEqual(addRoomMessage(second, "general", message), second);
  assert.deepEqual(addRoomMessage(second, "reels", message).reels, [message]);
});

test("ignores malformed, blank, and ID-less events", () => {
  for (const event of [null, {}, { id: " ", author: "Guest", text: "Hello" }, { id: "a", author: "Guest", text: " " }]) {
    assert.strictEqual(addRoomMessage(demoChatMessages, "general", event), demoChatMessages);
  }
});

test("local fixture IDs are unique and adding a message does not change the fixtures", () => {
  const ids = Object.values(demoChatMessages).flat().map(({ id }) => id);
  assert.equal(new Set(ids).size, ids.length);
  const appended = addRoomMessage(demoChatMessages, "general", {
    id: " demo-local-01 ", author: " Demo guest ", text: " Example "
  });
  assert.deepEqual(appended.general.at(-1), { id: "demo-local-01", author: "Demo guest", text: "Example" });
  assert.equal(demoChatMessages.general.length, 1);
});
