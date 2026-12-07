import assert from "node:assert/strict";
import { once } from "node:events";
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { test } from "node:test";
import { createServer as createViteServer } from "vite";

test("Vite serves /llms.txt as plain text with the WebMCP and API policy", async (t) => {
  const vite = await createViteServer({
    server: { middlewareMode: true, hmr: false },
    appType: "custom"
  });
  t.after(() => vite.close());
  const server = createServer(vite.middlewares).listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => new Promise((resolve, reject) => {
    server.close((error) => error ? reject(error) : resolve());
  }));

  const response = await fetch(`http://127.0.0.1:${server.address().port}/llms.txt`);
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type"), /^text\/plain\b/);
  const text = await response.text();
  const source = await readFile(new URL("../public/llms.txt", import.meta.url), "utf8");
  assert.equal(text, source);
  assert.ok([...text].every((character) => character.codePointAt(0) < 128));
  assert.match(text, /searchEvidenceClips - read-only/);
  assert.match(text, /sendSupportMessage - state-mutating/);
  assert.match(text, /requestUserInteraction/);
  assert.match(text, /verified Firebase bearer token/);
  assert.match(text, /No application-level rate limiter/);
});
