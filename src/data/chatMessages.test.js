import assert from "node:assert/strict";
import { test } from "node:test";
import { addRoomMessage, demoChatMessages } from "./chatMessages.js";

test("message IDs stay stable across updates and deduplicate within each room", () => {
  const message = { _id: "event-01", senderName: "Guest", text: "First message" };
  const first = addRoomMessage({}, "general", message);
  const second = addRoomMessage(first, "general", { ...message, _id: "event-02", text: "Second message" });

  assert.deepEqual(second.general.map(({ _id }) => _id), ["event-01", "event-02"]);
  assert.strictEqual(second.general[0], first.general[0]);
  assert.strictEqual(addRoomMessage(second, "general", message), second);
  assert.deepEqual(addRoomMessage(second, "reels", message).reels, [message]);
});

test("ignores malformed, blank, and ID-less events", () => {
  for (const event of [null, {}, { _id: " ", senderName: "Guest", text: "Hello" }, { _id: "a", senderName: "Guest", text: " " }]) {
    assert.strictEqual(addRoomMessage(demoChatMessages, "general", event), demoChatMessages);
  }
});

test("local fixture IDs are unique and adding a message does not change the fixtures", () => {
  const ids = Object.values(demoChatMessages).flat().map(({ _id }) => _id);
  assert.equal(new Set(ids).size, ids.length);
  const appended = addRoomMessage(demoChatMessages, "general", {
    _id: " demo-local-01 ", senderName: " Demo guest ", text: " Example "
  });
  assert.deepEqual(appended.general.at(-1), { _id: "demo-local-01", senderName: "Demo guest", text: "Example" });
  assert.equal(demoChatMessages.general.length, 1);
});

test("merges history, POST responses, and live events in order without re-adding a MongoDB ID", () => {
  const newest = { _id: "000000000000000000000002", senderName: "Guest", text: "Second", createdAt: "2026-12-07T10:01:00.000Z" };
  const older = { ...newest, _id: "000000000000000000000001", text: "First", createdAt: "2026-12-07T10:00:00.000Z" };
  const pushed = addRoomMessage({}, "general", newest);
  const history = addRoomMessage(pushed, "general", older);
  assert.deepEqual(history.general, [older, newest]);
  assert.strictEqual(addRoomMessage(history, "general", newest), history);
});
