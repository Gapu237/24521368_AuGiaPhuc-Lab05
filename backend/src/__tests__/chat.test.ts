import express from 'express';
import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { makeFirebaseGuard } from '../chat/auth.js';
import { authBodySchema, channelFor, messageBodySchema, roomForChannel } from '../chat/rooms.js';
import { app } from '../app.js';
describe('chat authorization and validation',()=>{
  it('rejects unauthenticated histories and mutation requests',async()=>{
    expect((await request(app).get('/api/v2/chat/rooms/community-appeal/messages')).status).toBe(401);
    expect((await request(app).post('/api/v2/chat/rooms/community-appeal/messages').send({text:'test'})).status).toBe(401);
    expect((await request(app).post('/api/v2/chat/pusher/auth').send({socket_id:'1.2',channel_name:'private-lab5-community-appeal'})).status).toBe(401);
  });
  it('invalid Firebase token returns 401 and does not execute handler',async()=>{
    const server=express();const verifier=vi.fn(async()=>{throw new Error()});
    server.get('/test',makeFirebaseGuard(verifier),(_req,res)=>res.sendStatus(200));
    expect((await request(server).get('/test').set('Authorization','Bearer invalid')).status).toBe(401);
    expect(verifier).toHaveBeenCalledWith('invalid');
  });
  it('verified identity derives from server token',async()=>{
    const server=express();
    server.get('/test',makeFirebaseGuard(async()=>({uid:'test-uid', name:'Test Person'})),(req,res)=>res.json((req as import('../chat/auth.js').AuthenticatedRequest).identity));
    expect((await request(server).get('/test').set('Authorization','Bearer valid')).body.uid).toBe('test-uid');
  });
  it('exactly two allowed private channels',()=>{
    expect(roomForChannel(channelFor('community-appeal'))).toBe('community-appeal');
    expect(roomForChannel(channelFor('hen-ho-nhung-khong-yeu'))).toBe('hen-ho-nhung-khong-yeu');
    expect(roomForChannel('private-lab5-admin')).toBeUndefined();
    expect(authBodySchema.safeParse({socket_id:'abc',channel_name:'private-x'}).success).toBe(false);
  });
  it('rejects blank, oversized and spoofed message fields',()=>{
    expect(messageBodySchema.safeParse({text:'  '}).success).toBe(false);
    expect(messageBodySchema.safeParse({text:'x'.repeat(1001)}).success).toBe(false);
    expect(messageBodySchema.safeParse({text:'hello',senderUid:'spoof'}).success).toBe(false);
  });
});
