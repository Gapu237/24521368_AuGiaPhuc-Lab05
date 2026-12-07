import express from "express";
import mongoose from "mongoose";
import { Reel } from "./Reel.js";
import { createMessageRouter } from "./messageRoutes.js";

export function createApp(reelModel = Reel, chat) {
  const app = express();
  app.disable("x-powered-by");

  app.use("/api", (_request, response, next) => {
    response.set("Cache-Control", "no-store");
    next();
  });

  app.get("/api/reels", async (_request, response) => {
    const reels = await reelModel.find({}).sort({ slug: 1 }).lean();
    response.json(reels);
  });

  app.patch("/api/v2/reels/:id/endorse", async (request, response) => {
    const { id } = request.params;
    if (!mongoose.isObjectIdOrHexString(id)) {
      return response.status(400).json({ error: "Invalid reel ID." });
    }

    const reel = await reelModel.findByIdAndUpdate(
      id,
      { $inc: { endorsements: 1 } },
      { new: true, runValidators: true }
    );

    if (!reel) {
      return response.status(404).json({ error: "Reel not found." });
    }

    response.json(reel);
  });

  app.use("/api/v2", createMessageRouter(chat));

  app.use("/api", (_request, response) => {
    response.status(404).json({ error: "API endpoint not found." });
  });

  app.use((error, _request, response, next) => {
    if (response.headersSent) return next(error);
    if (error instanceof URIError) {
      return response.status(400).json({ error: "Invalid reel ID." });
    }
    response.status(503).json({ error: "Reel data is temporarily unavailable." });
  });

  return app;
}

export async function listenApi(chat) {
  const port = Number(process.env.API_PORT ?? 3001);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("API_PORT must be an integer between 1 and 65535.");
  }

  return new Promise((resolve, reject) => {
    const server = createApp(Reel, chat).listen(port, "127.0.0.1", (error) => {
      if (error) reject(new Error(`Could not start the API on port ${port} (${error.code}).`, { cause: error }));
      else resolve(server);
    });
  });
}
