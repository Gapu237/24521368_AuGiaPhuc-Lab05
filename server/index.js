import mongoose from "mongoose";
import { listenApi } from "./app.js";
import { connectDatabase } from "./database.js";
import { startChatServices } from "./chatServices.js";

let chat;
let server;
let stopping;

function stop() {
  stopping ??= (async () => {
    try {
      if (server) await new Promise((resolve, reject) => {
        server.close((error) => error ? reject(error) : resolve());
      });
    } finally {
      try {
        await chat?.stop();
      } finally {
        await mongoose.disconnect();
      }
    }
  })();
  return stopping;
}

try {
  await connectDatabase();
  chat = await startChatServices();
  server = await listenApi(chat);
  console.log(`Reels API listening at http://127.0.0.1:${server.address().port}`);
  const shutdown = () => stop().catch(() => {
    console.error("The API could not shut down cleanly.");
    process.exitCode = 1;
  });
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
  await stop();
}
