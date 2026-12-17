import { z } from 'zod';
export const rooms = ['community-appeal', 'hen-ho-nhung-khong-yeu'] as const;
export const roomSchema = z.enum(rooms);
export type Room = z.infer<typeof roomSchema>;
export const channelFor = (room: Room) => 'private-lab5-' + room;
export const roomForChannel = (channel: string) => rooms.find(room => channelFor(room) === channel);
export const messageBodySchema = z.object({ text: z.string().trim().min(1).max(1000).refine(s => !/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/.test(s), 'Control characters are not allowed') }).strict();
export const authBodySchema = z.object({ socket_id:z.string().regex(/^\d+\.\d+$/), channel_name:z.string().max(100) }).strict();
