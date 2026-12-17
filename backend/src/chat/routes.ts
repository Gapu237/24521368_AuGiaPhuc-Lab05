import { Router } from 'express';
import mongoose from 'mongoose';
import { verifyFirebaseToken, firebaseConfigured, type AuthenticatedRequest } from './auth.js';
import { roomSchema, messageBodySchema, roomForChannel, authBodySchema } from './rooms.js';
import { Message, publicMessage } from './message.js';
import { getPusher, realtimeReady } from './realtime.js';
export const chatRouter = Router();
chatRouter.get('/health', (_req,res) => res.json({ firebase:firebaseConfigured(), pusher:!!getPusher(), stream:realtimeReady(), database:mongoose.connection.readyState===1 }));
chatRouter.use(verifyFirebaseToken);
chatRouter.post('/pusher/auth', (req,res) => {
  const parsed=authBodySchema.safeParse(req.body);
  if (!parsed.success || !roomForChannel(parsed.data.channel_name)) return res.status(400).json({error:'Invalid channel or socket'});
  const client=getPusher();
  if (!client) return res.status(503).json({error:'Realtime service unavailable'});
  return res.json(client.authorizeChannel(parsed.data.socket_id, parsed.data.channel_name));
});
chatRouter.get('/rooms/:room/messages', async (req,res) => {
  const room=roomSchema.safeParse(req.params.room);
  if (!room.success) return res.status(404).json({error:'Room not found'});
  if (mongoose.connection.readyState!==1) return res.status(503).json({error:'Database unavailable'});
  const records=await Message.find({room:room.data}).sort({createdAt:-1,_id:-1}).limit(100).lean();
  return res.json({items:records.reverse().map(record => publicMessage(record as unknown as Parameters<typeof publicMessage>[0]))});
});
chatRouter.post('/rooms/:room/messages', async (req,res) => {
  const room=roomSchema.safeParse(req.params.room);
  const body=messageBodySchema.safeParse(req.body);
  if (!room.success) return res.status(404).json({error:'Room not found'});
  if (!body.success) return res.status(400).json({error:'Invalid message; use 1–1000 characters'});
  if (mongoose.connection.readyState!==1) return res.status(503).json({error:'Database unavailable'});
  const identity=(req as AuthenticatedRequest).identity!;
  // Sender identity is derived from verified Firebase ID token, never request body.
  const record=await Message.create({room:room.data,text:body.data.text,senderUid:identity.uid,senderName:identity.name});
  // Change stream is the sole broadcaster; do not emit directly and duplicate messages.
  return res.status(201).json({item:publicMessage(record as Parameters<typeof publicMessage>[0])});
});
