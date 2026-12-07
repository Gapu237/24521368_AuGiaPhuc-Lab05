import { setTimeout as delay } from "node:timers/promises";
import { Message, publicMessage } from "./Message.js";

const activeWatchers = new WeakMap();

export function startMessageStream(broadcast, {
  model = Message,
  startAtOperationTime,
  retryMs = 1000,
  reportError = () => console.error("Chat change stream interrupted. Retrying.")
} = {}) {
  if (activeWatchers.has(model)) return activeWatchers.get(model);

  const abort = new AbortController();
  let stream;
  let resumeAfter;
  let closing;

  async function closeStream() {
    const current = stream;
    stream = undefined;
    try {
      await current?.close();
    } catch (error) {
      if (!abort.signal.aborted) reportError(error);
    }
  }

  async function watch() {
    while (!abort.signal.aborted) {
      try {
        if (!resumeAfter && !startAtOperationTime) {
          const response = await model.db.db.command({ ping: 1 });
          if (abort.signal.aborted) break;
          startAtOperationTime = response.operationTime;
        }
        const checkpoint = resumeAfter ? { resumeAfter } : { startAtOperationTime };
        stream = model.watch([{ $match: { operationType: "insert" } }], {
          ...checkpoint,
          maxAwaitTimeMS: 1000
        });

        while (!abort.signal.aborted) {
          const change = await stream.next();
          if (abort.signal.aborted) break;
          const doc = change.fullDocument;
          await broadcast(`room-${doc.roomId}`, "chat-message", publicMessage(doc));
          resumeAfter = change._id;
        }
      } catch (error) {
        if (!abort.signal.aborted) {
          reportError(error);
          if (error.code === 286) {
            // A token outside the oplog cannot be resumed. History remains in MongoDB.
            resumeAfter = undefined;
            startAtOperationTime = undefined;
          }
        }
      } finally {
        await closeStream();
      }

      if (!abort.signal.aborted) {
        await delay(retryMs, undefined, { signal: abort.signal }).catch(() => {});
      }
    }
  }

  const controller = {
    stop() {
      closing ??= (async () => {
        abort.abort();
        await closeStream();
        await work;
        activeWatchers.delete(model);
      })();
      return closing;
    }
  };

  activeWatchers.set(model, controller);
  const work = watch();
  return controller;
}
