import { useState } from "react";
import { getPusherConfig } from "../data/chatConfig";
import { addRoomMessage, chatRooms, demoChatMessages } from "../data/chatMessages";
import { useFirebaseAuth } from "../hooks/useFirebaseAuth";
import { useRealtimeRoom } from "../hooks/useRealtimeRoom";

export default function ChatSection() {
  const demo = getPusherConfig() === null;
  const [roomId, setRoomId] = useState(chatRooms[0].id);
  const [messagesByRoom, setMessagesByRoom] = useState(() => demo ? demoChatMessages : {});
  const [draft, setDraft] = useState("");
  const auth = useFirebaseAuth();
  const messages = messagesByRoom[roomId] ?? [];

  useRealtimeRoom(roomId, (message) => {
    setMessagesByRoom((previous) => addRoomMessage(previous, roomId, message));
  });

  function submitLocalMessage(event) {
    event.preventDefault();
    if (!demo || !draft.trim()) return;

    const message = { id: crypto.randomUUID(), author: "Demo guest", text: draft };
    setMessagesByRoom((previous) => addRoomMessage(previous, roomId, message));
    setDraft("");
  }

  let authStatus = "Firebase is not configured. Sign-in is unavailable.";
  if (auth.configured) {
    if (!auth.ready) authStatus = auth.error ? "Firebase sign-in is unavailable." : "Checking Firebase sign-in…";
    else authStatus = auth.user ? `Signed in as ${auth.user.displayName || auth.user.email || "Google user"}.` : "Signed out.";
  }

  return (
    <div className="chat-section">
      <p className="chat-mode">
        {demo ? "Local demo · messages stay in this tab." : "Pusher receive-only · public demo rooms."}
      </p>
      <div className="chat-settings">
        <div className="chat-field">
          <label htmlFor="chat-room">Room</label>
          <select id="chat-room" value={roomId} onChange={(event) => setRoomId(event.target.value)}>
            {chatRooms.map((room) => <option key={room.id} value={room.id}>{room.label}</option>)}
          </select>
        </div>
        <div className="chat-auth">
          <p role="status">{authStatus}</p>
          <button type="button" onClick={auth.changeAuth} disabled={!auth.ready || auth.pending}>
            {auth.pending ? "Working…" : auth.user ? "Sign out" : "Sign in with Google"}
          </button>
          {auth.error && <p role="alert">{auth.error}</p>}
        </div>
      </div>
      <div className="chat-history" role="log" aria-label="Room messages" tabIndex={0}>
        {messages.length ? (
          <ol>
            {messages.map(({ id, author, text }) => (
              <li key={id}>
                <strong>{author}</strong>
                <p>{text}</p>
              </li>
            ))}
          </ol>
        ) : <p>No messages in this room yet.</p>}
      </div>
      <form className="chat-composer" onSubmit={submitLocalMessage}>
        <div className="chat-field">
          <label htmlFor="chat-message">Message</label>
          <textarea
            id="chat-message"
            rows={3}
            maxLength={500}
            value={draft}
            aria-describedby="chat-composer-help"
            onChange={(event) => setDraft(event.target.value)}
          />
          <p id="chat-composer-help">Real message submission requires Exercise 2.2.</p>
        </div>
        <button type="submit" disabled={!demo || !draft.trim()}>
          {demo ? "Add local message" : "Send message"}
        </button>
      </form>
    </div>
  );
}
