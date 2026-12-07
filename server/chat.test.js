import assert from "node:assert/strict";
import { once } from "node:events";
import { test } from "node:test";
import { Message } from "./Message.js";
import { createApp } from "./app.js";
import { startChatServices } from "./chatServices.js";

const entry = { roomId: "general", senderUid: "firebase-user", senderName: "Test user", role: "member", text: "Hello" };

test("Message validates room, identity, role and text and enables timestamps", () => {
  assert.equal(Message.schema.options.timestamps, true);
  assert.equal(new Message(entry).validateSync(), undefined);
  for (const [field, invalid] of Object.entries({
    roomId: "private/room", senderUid: "x".repeat(129), senderName: " ",
    role: "owner", text: "x".repeat(501)
  })) {
    assert.ok(new Message({ ...entry, [field]: invalid }).validateSync().errors[field]);
    assert.ok(new Message({ ...entry, [field]: undefined }).validateSync().errors[field]);
  }
  assert.equal(new Message({ ...entry, text: "  Hello  " }).text, "Hello");
});

async function api(t, options) {
  const server = createApp(undefined, options).listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => new Promise((resolve) => server.close(resolve)));
  return `http://127.0.0.1:${server.address().port}/api/v2`;
}

test("chat routes reject missing and invalid tokens before reading or writing", async (t) => {
  const verifier = t.mock.fn(async () => { throw new Error("Invalid mock token"); });
  const base = await api(t, { verifyToken: verifier, messageModel: {} });
  for (const method of ["GET", "POST"]) {
    const path = base + "/rooms/general/messages";
    const absent = await fetch(path, { method });
    assert.equal(absent.status, 401);
    await absent.json();
    const invalid = await fetch(path, { method, headers: { Authorization: "Bearer invalid" } });
    assert.equal(invalid.status, 401);
    await invalid.json();
  }
  assert.deepEqual(verifier.mock.calls.map(({ arguments: args }) => args), [["invalid", true], ["invalid", true]]);
});

test("valid tokens supply trusted identity and role, with room and body validation", async (t) => {
  const verifyToken = async (token, checkRevoked) => {
    assert.equal(token, "verified");
    assert.equal(checkRevoked, true);
    return { uid: "uid-verified", name: "Verified name", role: "admin" };
  };
  const create = t.mock.fn(async (data) => ({
    ...data, _id: "000000000000000000000001", createdAt: new Date("2026-12-07T12:00:00Z")
  }));
  const base = await api(t, { verifyToken, messageModel: { create } });
  const post = (room, body) => fetch(`${base}/rooms/${room}/messages`, {
    method: "POST",
    headers: { Authorization: "Bearer verified", "Content-Type": "application/json" },
    body
  });

  for (const [room, body, status] of [
    ["unknown", '{"text":"hello"}', 404],
    ["general", '{"text":" "}', 400],
    ["general", 'broken-json', 400],
    ["general", JSON.stringify({ text: "x".repeat(9000) }), 413]
  ]) {
    const response = await post(room, body);
    assert.equal(response.status, status);
    await response.json();
  }

  const response = await post("reels", JSON.stringify({
    roomId: "evidence", senderUid: "imposter", senderName: "Imposter", role: "member", text: " Message "
  }));
  assert.equal(response.status, 201);
  assert.deepEqual(await response.json(), {
    _id: "000000000000000000000001", senderName: "Verified name", text: "Message", createdAt: "2026-12-07T12:00:00.000Z"
  });
  assert.deepEqual(create.mock.calls.map(({ arguments: args }) => args[0]), [
    { roomId: "reels", senderUid: "uid-verified", senderName: "Verified name", role: "admin", text: "Message" }
  ]);
});

test("missing server configuration disables live chat without accepting demo credentials", async (t) => {
  assert.equal(await startChatServices({ PUSHER_KEY: "incomplete" }), undefined);
  const base = await api(t);
  assert.deepEqual(await (await fetch(base + "/chat/status")).json(), { enabled: false });
  const response = await fetch(base + "/rooms/general/messages", {
    method: "POST", headers: { Authorization: "Bearer demo" }
  });
  assert.equal(response.status, 503);
  await response.json();
});

test("live startup refuses Firebase Auth emulator verification", async () => {
  await assert.rejects(startChatServices({
    FIREBASE_PROJECT_ID: "test", FIREBASE_CLIENT_EMAIL: "test@example.test", FIREBASE_PRIVATE_KEY: "test",
    PUSHER_APP_ID: "test", PUSHER_KEY: "test", PUSHER_SECRET: "test", PUSHER_CLUSTER: "test",
    FIREBASE_AUTH_EMULATOR_HOST: "localhost:9099"
  }), /Unset FIREBASE_AUTH_EMULATOR_HOST/);
});
