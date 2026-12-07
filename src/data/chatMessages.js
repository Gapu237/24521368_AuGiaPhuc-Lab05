export const demoChatMessages = {
  general: [{ _id: "demo-general", senderName: "Demo fixture", text: "This is a local example conversation." }],
  reels: [{ _id: "demo-reels", senderName: "Demo fixture", text: "Use this room to preview a conversation about the demo reels." }],
  evidence: [{ _id: "demo-evidence", senderName: "Demo fixture", text: "Use this room to preview a conversation about the synthetic Evidence cards." }]
};

export function addRoomMessage(messagesByRoom, roomId, message) {
  if (typeof message?._id !== "string" || typeof message.senderName !== "string" || typeof message.text !== "string") {
    return messagesByRoom;
  }

  const entry = {
    _id: message._id.trim(),
    senderName: message.senderName.trim(),
    text: message.text.trim(),
    ...(typeof message.createdAt === "string" ? { createdAt: message.createdAt } : {})
  };
  const messages = messagesByRoom[roomId] ?? [];
  if (!entry._id || !entry.senderName || !entry.text || messages.some((item) => item._id === entry._id)) {
    return messagesByRoom;
  }

  const next = [...messages, entry];
  if (entry.createdAt) {
    next.sort((first, second) => (first.createdAt ?? "").localeCompare(second.createdAt ?? "")
      || first._id.localeCompare(second._id));
  }
  return { ...messagesByRoom, [roomId]: next };
}
