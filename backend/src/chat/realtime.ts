import Pusher from 'pusher';
import { Message, publicMessage } from './message.js';
import { channelFor, roomSchema, rooms } from './rooms.js';

let pusher: Pusher | undefined;
export function getPusher() {
  const { PUSHER_APP_ID, PUSHER_KEY, PUSHER_SECRET, PUSHER_CLUSTER } = process.env;
  if (!PUSHER_APP_ID || !PUSHER_KEY || !PUSHER_SECRET || !PUSHER_CLUSTER) return undefined;
  pusher ??= new Pusher({ appId:PUSHER_APP_ID, key:PUSHER_KEY, secret:PUSHER_SECRET, cluster:PUSHER_CLUSTER, useTLS:true });
  return pusher;
}
let stream: ReturnType<typeof Message.watch> | undefined;
let ready = false;
export const realtimeReady = () => ready;
export async function startChatStream() {
  const client = getPusher();
  if (!client || stream) return;
  await Message.init();
  // Only inserts in the two permitted chat rooms. No other collections or updates watched.
  stream = Message.watch([{ $match: { operationType:'insert', 'fullDocument.room':{ $in: [...rooms] } } }]);
  ready = true;
  stream.on('change', event => {
    if (event.operationType !== 'insert') return;
    const document = event.fullDocument;
    const room = roomSchema.safeParse(document.room);
    if (!room.success) return;
    void client.trigger(channelFor(room.data), 'message-created', publicMessage(document as Parameters<typeof publicMessage>[0]))
      .catch(() => { console.error('Pusher delivery failed; refresh history to recover persisted messages.'); });
  });
  stream.on('error', () => { ready = false; console.error('Chat change stream failed; restart service to resume realtime delivery.'); });
  stream.on('close', () => { ready = false; });
}
export async function stopChatStream() { ready = false; const previous=stream; stream=undefined; await previous?.close(); }
