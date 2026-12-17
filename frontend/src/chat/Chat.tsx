import { useEffect,useRef,useState } from 'react';
import { GoogleAuthProvider,onAuthStateChanged,signInWithPopup,signOut,type User } from 'firebase/auth';
import { firebaseAuth } from './firebase';
import { useRoomChat,type Room } from './useRoomChat';
const rooms: {id:Room;label:string;description:string}[]=[
  {id:'community-appeal',label:'Community Appeal Hub',description:'Evidence verification and neutral review'},
  {id:'hen-ho-nhung-khong-yeu',label:'Hen Ho Nhung Khong Yeu',description:'Tactical discussion room'},
];
export function Chat({apiUrl}:{apiUrl:string}) {
  const [user,setUser]=useState<User|null>(null);
  const [room,setRoom]=useState<Room>('community-appeal');
  const [drawer,setDrawer]=useState(false);
  const [text,setText]=useState('');
  const [error,setError]=useState('');
  const [sending,setSending]=useState(false);
  const bottom=useRef<HTMLDivElement>(null);
  const {messages,status,live,send}=useRoomChat(apiUrl,user,room);
  useEffect(()=>{ if(firebaseAuth)return onAuthStateChanged(firebaseAuth,setUser,()=>setError('Authentication unavailable')); },[]);
  useEffect(()=>{bottom.current?.scrollIntoView({block:'nearest'});},[messages,room]);
  const login=async()=>{if(!firebaseAuth)return;setError('');try{await signInWithPopup(firebaseAuth,new GoogleAuthProvider());}catch{setError('Google sign-in failed. Check Firebase authorized domains and popup permissions.');}};
  const logout=async()=>{if(firebaseAuth)try{await signOut(firebaseAuth);}catch{setError('Sign out failed');}};
  const submit=async(event:React.FormEvent)=>{event.preventDefault();const value=text.trim();if(!value||sending)return;setSending(true);setError('');try{await send(value);setText('');}catch(e){setError(e instanceof Error?e.message:'Send failed');}finally{setSending(false);}};
  return <section className="chat-shell" aria-label="Realtime chat">
    <div className="chat-layout">
      <header className="chat-header"><div><h2>Community Rooms</h2><p role="status">{status}</p></div>
      {user?<button onClick={()=>void logout()}>Sign out</button>:<button disabled={!firebaseAuth} onClick={()=>void login()}>Sign in with Google</button>}</header>
      {!firebaseAuth&&<p className="chat-notice">Firebase is not configured. Refer to README for Firebase and Pusher setup. Authentication is never bypassed.</p>}
      <button className="drawer-button" aria-expanded={drawer} aria-controls="room-drawer" onClick={()=>setDrawer(v=>!v)}>{drawer?'Close rooms':'Choose room'}</button>
      <aside id="room-drawer" className={'room-drawer'+(drawer?' is-open':'')} aria-label="Chat rooms">{rooms.map(r=><button key={r.id} aria-pressed={room===r.id} onClick={()=>{setRoom(r.id);setDrawer(false);setText('');}}><strong>{r.label}</strong><span>{r.description}</span></button>)}</aside>
      <div className="room-content"><h3>{rooms.find(r=>r.id===room)?.label}</h3>
        {!user?<p className="chat-notice">Sign in with Google to view and send messages.</p>:<>
          {!live&&<p className="chat-notice">Realtime not connected. Saved history is still authoritative; switching rooms reloads it.</p>}
          <div className="message-list" role="log" aria-label="Room messages" aria-live="polite">{messages.length===0&&<p>No messages in this room.</p>}{messages.map(m=><article key={m._id} className={'chat-bubble'+(m.senderUid===user.uid?' own':'')}><div><strong>{m.senderName}</strong><time dateTime={m.createdAt}>{new Date(m.createdAt).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'})}</time></div><p>{m.text}</p></article>)}<div ref={bottom}/></div>
          <form className="message-form" onSubmit={submit}><label htmlFor="chat-message">Message</label><textarea id="chat-message" value={text} onChange={e=>setText(e.target.value)} maxLength={1000} rows={2} placeholder="Write a respectful message"/><button type="submit" disabled={!text.trim()||sending}>{sending?'Sending…':'Send'}</button></form>
        </>}
        {error&&<p role="alert" className="chat-notice">{error}</p>}
      </div>
    </div>
  </section>;
}
