import { useEffect, useState } from "react";
import ChatConversation from "./ChatConversation";
import { getChatStatus } from "../data/chatApi";
import { getPusherConfig } from "../data/chatConfig";
import { chatRooms } from "../data/chatRooms";
import { useFirebaseAuth } from "../hooks/useFirebaseAuth";

export default function ChatSection() {
  const [roomId, setRoomId] = useState(chatRooms[0].id);
  const [serverStatus, setServerStatus] = useState("checking");
  const auth = useFirebaseAuth();
  const clientConfigured = auth.configured && getPusherConfig() !== null;
  const demo = !clientConfigured || serverStatus === "demo";
  const user = clientConfigured && serverStatus === "live" ? auth.user : null;

  useEffect(() => {
    if (!clientConfigured) return;
    const controller = new AbortController();

    getChatStatus(controller.signal).then(({ enabled }) => {
      if (!controller.signal.aborted) setServerStatus(enabled ? "live" : "demo");
    }).catch(() => {
      if (!controller.signal.aborted) setServerStatus("unavailable");
    });

    return () => controller.abort();
  }, [clientConfigured]);

  let authStatus = "Firebase is not configured. Sign-in is unavailable.";
  if (auth.configured) {
    if (!auth.ready) authStatus = auth.error ? "Firebase sign-in is unavailable." : "Checking Firebase sign-in…";
    else authStatus = auth.user ? `Signed in as ${auth.user.displayName || auth.user.email || "Google user"}.` : "Signed out.";
  }

  const mode = demo ? "Local demo · messages stay in this tab." : {
    checking: "Checking live Chat availability…",
    live: "Live Chat · public demo rooms.",
    unavailable: "Could not reach live Chat. Reopen this tab to retry."
  }[serverStatus];

  return (
    <div className="chat-section">
      <p className="chat-mode" role="status">{mode}</p>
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
      <ChatConversation key={demo ? "demo" : `live-${user?.uid ?? ""}`} roomId={roomId} demo={demo} user={user} />
    </div>
  );
}
