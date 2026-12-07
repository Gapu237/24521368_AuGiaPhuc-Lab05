import express from "express";
import { chatRoomIds, maxMessageLength } from "../src/data/chatRooms.js";
import { Message, publicMessage } from "./Message.js";
import { requireFirebaseToken } from "./verifyFirebaseToken.js";

export function createMessageRouter({ verifyToken, messageModel = Message } = {}) {
  const router = express.Router();
  const requireToken = requireFirebaseToken(verifyToken);

  router.get("/chat/status", (_request, response) => {
    response.json({ enabled: Boolean(verifyToken) });
  });

  function verifyRoom(request, response, next) {
    if (!chatRoomIds.includes(request.params.roomId)) {
      return response.status(404).json({ error: "Room not found." });
    }
    next();
  }

  router.route("/rooms/:roomId/messages")
    .get(requireToken, verifyRoom, async (request, response) => {
      const messages = await messageModel.find({ roomId: request.params.roomId })
        .sort({ createdAt: -1, _id: -1 }).limit(50).lean();

      response.json(messages.reverse().map(publicMessage));
    })
    .post(requireToken, verifyRoom, express.json({ limit: "8kb" }), async (request, response) => {
      const text = typeof request.body?.text === "string" ? request.body.text.trim() : "";
      if (!text || text.length > maxMessageLength) {
        return response.status(400).json({ error: `Enter a message of 1–${maxMessageLength} characters.` });
      }

      const message = await messageModel.create({
        roomId: request.params.roomId,
        ...request.chatSender,
        text
      });
      response.status(201).json(publicMessage(message));
    });

  router.use((error, _request, response, next) => {
    if (response.headersSent) return next(error);
    if (error.type === "entity.too.large") {
      return response.status(413).json({ error: "Message request is too large." });
    }
    if (error.type === "entity.parse.failed" || error instanceof URIError) {
      return response.status(400).json({ error: "Invalid chat request." });
    }
    response.status(503).json({ error: "Chat is temporarily unavailable." });
  });

  return router;
}
