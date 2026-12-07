import assert from "node:assert/strict";
import { test } from "node:test";
import { startMessageStream } from "./changeStream.js";

test("reopens a failed MongoDB cursor at its last completed broadcast", { timeout: 3000 }, async () => {
  const initialTime = { time: 1 };
  const resumeToken = { token: 1 };
  const changes = [{
    _id: resumeToken,
    fullDocument: { _id: "document", roomId: "general", text: "Message", senderName: "Sender", createdAt: new Date(0) }
  }];
  const watches = [];
  const broadcasts = [];
  const errors = [];
  let ready;
  let finish;
  const reopened = new Promise((resolve) => { ready = resolve; });

  const model = {
    watch(pipeline, options) {
      assert.deepEqual(pipeline, [{ $match: { operationType: "insert" } }]);
      const first = watches.length === 0;
      watches.push(options);
      return first ? {
        async next() {
          if (changes.length) return changes.shift();
          throw new Error("Cursor interrupted");
        },
        async close() {}
      } : {
        next() {
          return new Promise((resolve) => {
            finish = resolve;
            ready();
          });
        },
        async close() { finish(); }
      };
    }
  };
  const watcher = startMessageStream((...args) => broadcasts.push(args), {
    model, startAtOperationTime: initialTime, retryMs: 1, reportError: (error) => errors.push(error.message)
  });

  try {
    await reopened;
    assert.equal(watches[0].startAtOperationTime, initialTime);
    assert.equal(watches[1].resumeAfter, resumeToken);
    assert.equal(broadcasts.length, 1);
    assert.deepEqual(errors, ["Cursor interrupted"]);
  } finally {
    await watcher.stop();
  }
});
