import { useEffect, useEffectEvent } from "react";
import { sendRoomMessage } from "../data/chatApi";
import { chatRoomIds, maxMessageLength } from "../data/chatRooms";
import { registerWebMcpTool } from "./registerWebMcpTool";

const tool = {
  name: "sendSupportMessage",
  description: "Send a message to a public demo Chat room after Google sign-in and explicit human confirmation.",
  inputSchema: {
    type: "object",
    properties: {
      roomId: { type: "string", enum: chatRoomIds },
      message: { type: "string", minLength: 1, maxLength: maxMessageLength }
    },
    required: ["roomId", "message"],
    additionalProperties: false
  },
  annotations: { readOnlyHint: false, consequentialHint: true }
};

export function useSupportMessageMcp(user, onSent) {
  const handleSent = useEffectEvent((roomId, message) => onSent(roomId, message));

  useEffect(() => {
    const lifetime = new AbortController();

    async function execute(input, client) {
      const { roomId, message } = input ?? {};
      const text = typeof message === "string" ? message.trim() : "";
      if (!chatRoomIds.includes(roomId) || !text || message.length > maxMessageLength) {
        return { status: "invalid_input", error: `Choose a listed room and enter 1–${maxMessageLength} characters.` };
      }

      if (typeof client?.requestUserInteraction !== "function" || typeof window.confirm !== "function") {
        return { status: "confirmation_unavailable", error: "This browser cannot request WebMCP human confirmation." };
      }
      if (!user) return { status: "authentication_required", error: "Sign in to live Chat before sending." };

      const signal = client.signal ? AbortSignal.any([lifetime.signal, client.signal]) : lifetime.signal;
      if (signal.aborted) return { status: "cancelled" };

      let dialogApproved = false;
      let dialogShown = false;
      let awaitingInteraction = true;
      let approved;
      try {
        approved = await client.requestUserInteraction(async () => {
          if (signal.aborted || dialogShown || !awaitingInteraction) return false;
          dialogShown = true;
          dialogApproved = window.confirm(`Send this message to public room "${roomId}"?\n\n${text}`) === true;
          return dialogApproved;
        });
      } catch {
        return { status: "cancelled" };
      } finally {
        awaitingInteraction = false;
      }

      if (signal.aborted || approved !== true || !dialogApproved) return { status: "cancelled" };

      try {
        const sent = await sendRoomMessage(roomId, user, text, signal);
        if (!signal.aborted) handleSent(roomId, sent);
        return { status: "sent", messageId: sent._id };
      } catch {
        return { status: "failed", error: "Could not confirm delivery. Check the room history before retrying." };
      }
    }

    return registerWebMcpTool({ ...tool, execute }, lifetime);
  }, [user]);
}
