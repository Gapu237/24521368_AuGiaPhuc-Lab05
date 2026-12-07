import mongoose from "mongoose";
import { chatRoomIds, maxMessageLength } from "../src/data/chatRooms.js";

const messageSchema = new mongoose.Schema({
  roomId: { type: String, required: true, enum: chatRoomIds },
  senderUid: { type: String, required: true, trim: true, maxlength: 128 },
  senderName: { type: String, required: true, trim: true, maxlength: 120 },
  role: { type: String, required: true, enum: ["member", "admin"] },
  text: { type: String, required: true, trim: true, maxlength: maxMessageLength }
}, { timestamps: true, bufferCommands: false, versionKey: false });

messageSchema.index({ roomId: 1, createdAt: -1, _id: -1 });

export const Message = mongoose.model("Message", messageSchema);

export function publicMessage({ _id, text, senderName, createdAt }) {
  return { _id: String(_id), text, senderName, createdAt: createdAt.toISOString() };
}
