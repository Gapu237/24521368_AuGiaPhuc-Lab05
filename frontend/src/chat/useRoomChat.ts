import { useEffect, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import Pusher from 'pusher-js';
export type Room='community-appeal'|'hen-ho-nhung-khong-yeu';
export type Message = { _id:string; room:Room; senderUid:string; senderName:string; text:string; createdAt:string };
const channelFor=(room:Room)=>'private-lab5-'+room;
export function mergeMessages(previous:Message[], incoming:Message[]):Message[] {
  return [...new Map([...previous,...incoming].map(message=>[message._id,message])).values()]
    .sort((a,b)=>a.createdAt.localeCompare(b.createdAt)||a._id.localeCompare(b._id)).slice(-100);
}
const key=import.meta.env.VITE_PUSHER_KEY;
const cluster=import.meta.env.VITE_PUSHER_CLUSTER;
export function useRoomChat(apiUrl:string,user:User|null,room:Room) {
  const [messages,setMessages]=useState<Message[]>([]);
  const [status,setStatus]=useState('Sign in to join');
  const [live,setLive]=useState(false);
  const pusherRef=useRef<Pusher|null>(null);
  const [connection,setConnection]=useState<Pusher|null>(null);
  const roomRef=useRef(room); roomRef.current=room;
  const userRef=useRef(user); userRef.current=user;
  // One socket for a signed-in user. Room changes, token refresh and sends do not recreate it.
  useEffect(()=>{
    if (!user) { setConnection(null); setLive(false); setStatus('Sign in to join'); return; }
    if (!key || !cluster) {setConnection(null);setStatus('Pusher not configured — saved messages available');return;}
    const client=new Pusher(key,{cluster,forceTLS:true,channelAuthorization:{
      endpoint:apiUrl+'/api/v2/chat/pusher/auth',transport:'ajax',
      customHandler: async (params,callback)=>{
        try {
          const token=await user.getIdToken();
          const response=await fetch(apiUrl+'/api/v2/chat/pusher/auth',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+token},body:JSON.stringify({socket_id:params.socketId,channel_name:params.channelName})});
          if(!response.ok)throw new Error('Channel authorization rejected');
          callback(null,await response.json());
        } catch {callback(new Error('Channel authorization failed'),null);}
      }
    }});
    pusherRef.current=client;setConnection(client);
    const state=(change:{current:string})=>{setLive(change.current==='connected');setStatus(change.current==='connected'?'Realtime connected':('Realtime '+change.current));};
    client.connection.bind('state_change',state);
    state({current:client.connection.state});
    return ()=>{client.connection.unbind('state_change',state);client.disconnect();if(pusherRef.current===client)pusherRef.current=null;};
  // Same Firebase UID throughout token refresh. Token fetched fresh for each authorization.
  },[apiUrl,user?.uid]);
  useEffect(()=>{
    setMessages([]);
    if(!user)return;
    const controller=new AbortController();
    const load=async()=>{
      try {
        const token=await user.getIdToken();
        const r=await fetch(`${apiUrl}/api/v2/chat/rooms/${room}/messages`,{signal:controller.signal,headers:{Authorization:'Bearer '+token}});
        if(!r.ok)throw new Error('History unavailable');
        const data=await r.json() as {items:Message[]};
        if(!controller.signal.aborted)setMessages(prev=>mergeMessages(prev,data.items.filter(m=>m.room===room)));
      } catch {if(!controller.signal.aborted)setStatus('Could not load saved messages');}
    };
    const name=channelFor(room);
    const channel=connection?.subscribe(name);
    const handler=(message:Message)=>{if(!controller.signal.aborted&&message.room===room)setMessages(prev=>mergeMessages(prev,[message]));};
    const failed=()=>setStatus('Room authorization failed');
    channel?.bind('message-created',handler);
    channel?.bind('pusher:subscription_succeeded',load);
    channel?.bind('pusher:subscription_error',failed);
    void load();
    return ()=>{controller.abort();channel?.unbind('message-created',handler);channel?.unbind('pusher:subscription_succeeded',load);channel?.unbind('pusher:subscription_error',failed);connection?.unsubscribe(name);};
  },[apiUrl,user?.uid,room,connection]);
  const send=async(text:string)=>{
    if(!user)throw new Error('Sign in first');
    const target=room, uid=user.uid;
    const token=await user.getIdToken();
    const r=await fetch(`${apiUrl}/api/v2/chat/rooms/${target}/messages`,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({text})});
    if(!r.ok)throw new Error('Message not saved ('+r.status+')');
    const {item}=await r.json() as {item:Message};
    if(roomRef.current===target&&userRef.current?.uid===uid)setMessages(prev=>mergeMessages(prev,[item]));
  };
  return {messages:messages.filter(message=>message.room===room),status,live,send};
}
