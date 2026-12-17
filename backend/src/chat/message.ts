import mongoose, { Schema } from 'mongoose';
import { rooms } from './rooms.js';
const schema = new Schema({
  room: { type: String, enum: rooms, required: true },
  senderUid: { type: String, required: true },
  senderName: { type: String, required: true, maxlength: 100 },
  text: { type: String, required: true, maxlength: 1000 },
}, { timestamps: true, versionKey: false });
schema.index({ room: 1, createdAt: -1, _id: -1 });
export const Message = mongoose.models.ChatMessage ?? mongoose.model('ChatMessage', schema);
export function publicMessage(message: { _id: unknown; room: string; senderUid: string; senderName: string; text: string; createdAt: Date | string }) {
  return { _id: String(message._id), room: message.room, senderUid: message.senderUid, senderName: message.senderName, text: message.text, createdAt: message.createdAt };
}
