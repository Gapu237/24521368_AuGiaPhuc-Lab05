export const chatRooms = [
  { id: "general", label: "General" },
  { id: "reels", label: "Reels" },
  { id: "evidence", label: "Evidence" }
];

export const demoChatMessages = {
  general: [{ id: "demo-general", author: "Demo fixture", text: "This is a local example conversation." }],
  reels: [{ id: "demo-reels", author: "Demo fixture", text: "Use this room to preview a conversation about the demo reels." }],
  evidence: [{ id: "demo-evidence", author: "Demo fixture", text: "Use this room to preview a conversation about the synthetic Evidence cards." }]
};

export function addRoomMessage(messagesByRoom, roomId, message) {
  if (typeof message?.id !== "string" || typeof message.author !== "string" || typeof message.text !== "string") {
    return messagesByRoom;
  }

  const { id, author, text } = message;
  const entry = { id: id.trim(), author: author.trim(), text: text.trim() };
  const messages = messagesByRoom[roomId] ?? [];
  if (!entry.id || !entry.author || !entry.text || messages.some((item) => item.id === entry.id)) {
    return messagesByRoom;
  }

  return { ...messagesByRoom, [roomId]: [...messages, entry] };
}
