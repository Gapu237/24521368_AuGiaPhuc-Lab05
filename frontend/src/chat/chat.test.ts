import { describe,expect,it } from 'vitest';
import { mergeMessages,type Message } from './useRoomChat';
describe('room message reducer',()=>{
  it('deduplicates 20+ messages and orders history and events',()=>{
    const messages:Message[]=Array.from({length:25},(_,i)=>({_id:String(i),room:'community-appeal',senderUid:'user',senderName:'Test',text:'Synthetic test',createdAt:new Date(i*1000).toISOString()}));
    expect(mergeMessages(messages.slice().reverse(),messages)).toEqual(messages);
  });
});
