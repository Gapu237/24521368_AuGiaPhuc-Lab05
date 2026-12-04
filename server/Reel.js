import mongoose from "mongoose";

const reelSchema = new mongoose.Schema({
  slug: { type: String, required: true, unique: true, match: /^[a-z0-9-]+$/ },
  title: { type: String, required: true },
  description: { type: String, required: true },
  videoFile: { type: String, required: true },
  endorsements: { type: Number, default: 0, min: 0 }
}, { bufferCommands: false, versionKey: false });

export const Reel = mongoose.model("Reel", reelSchema);
