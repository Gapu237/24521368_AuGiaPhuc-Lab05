import { useEffect, useState } from "react";
import { Send } from "lucide-react";
import { loadRoomMessages, sendRoomMessage } from "../data/chatApi";
import { addRoomMessage, demoChatMessages } from "../data/chatMessages";
import { maxMessageLength } from "../data/chatRooms";
import { useRealtimeRoom } from "../hooks/useRealtimeRoom";
import { useSupportMessageMcp } from "../hooks/useSupportMessageMcp";
import styles from "./ChatConversation.module.css";

export default function ChatConversation({ roomId, demo, user }) {
  const [messagesByRoom, setMessagesByRoom] = useState(() => demo ? demoChatMessages : {});
  const [draft, setDraft] = useState({ roomId, text: "" });
  const [pending, setPending] = useState(false);
  const [historyError, setHistoryError] = useState(null);
  const [sendError, setSendError] = useState(null);
  const [subscriptionVersion, setSubscriptionVersion] = useState(0);
  const messages = messagesByRoom[roomId] ?? [];
  const text = draft.roomId === roomId ? draft.text : "";

  useSupportMessageMcp(user, (destination, message) => {
    setMessagesByRoom((previous) => addRoomMessage(previous, destination, message));
  });

  useRealtimeRoom(user ? roomId : null, (message) => {
    setMessagesByRoom((previous) => addRoomMessage(previous, roomId, message));
  }, () => setSubscriptionVersion((version) => version + 1));

  useEffect(() => {
    if (!user) return;
    const controller = new AbortController();

    loadRoomMessages(roomId, user, controller.signal).then((history) => {
      if (controller.signal.aborted) return;
      setMessagesByRoom((previous) => history.reduce((rooms, message) => (
        addRoomMessage(rooms, roomId, message)
      ), previous));
      setHistoryError(null);
    }).catch((error) => {
      if (!controller.signal.aborted) setHistoryError({ roomId, message: error.message });
    });

    return () => controller.abort();
  }, [roomId, user, subscriptionVersion]);

  async function submitMessage(event) {
    event.preventDefault();
    if (pending || !text.trim() || (!demo && !user)) return;
    setSendError(null);

    if (demo) {
      const message = { _id: crypto.randomUUID(), senderName: "Demo guest", text };
      setMessagesByRoom((previous) => addRoomMessage(previous, roomId, message));
      setDraft({ roomId, text: "" });
      return;
    }

    setPending(true);
    try {
      const message = await sendRoomMessage(roomId, user, text);
      setMessagesByRoom((previous) => addRoomMessage(previous, roomId, message));
      setDraft({ roomId, text: "" });
    } catch (error) {
      setSendError({ roomId, message: error.message });
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <div className="chat-history" role="log" aria-label="Room messages" tabIndex={0}>
        {messages.length ? (
          <ol>
            {messages.map(({ _id, senderName, text }) => (
              <li key={_id}>
                <strong>{senderName}</strong>
                <p>{text}</p>
              </li>
            ))}
          </ol>
        ) : <p>{demo || user ? "No messages in this room yet." : "Sign in to load room messages."}</p>}
      </div>
      {historyError?.roomId === roomId && <p role="alert">{historyError.message}</p>}
      <form className={`chat-composer ${styles.composer}`} onSubmit={submitMessage}>
        <div className="chat-field">
          <label htmlFor="chat-message">Message</label>
          <textarea
            id="chat-message"
            rows={3}
            maxLength={maxMessageLength}
            value={text}
            disabled={pending || (!demo && !user)}
            aria-describedby="chat-composer-help"
            onChange={(event) => setDraft({ roomId, text: event.target.value })}
          />
          <p id="chat-composer-help">
            {demo ? "Local messages do not leave this tab." : "Live demo rooms are public. Use synthetic test messages."}
          </p>
          {sendError?.roomId === roomId && <p role="alert">{sendError.message}</p>}
        </div>
        <button
          type="submit"
          className="tw:inline-flex tw:items-center tw:gap-2"
          disabled={pending || !text.trim() || (!demo && !user)}
        >
          <Send size={16} aria-hidden="true" />
          {pending ? "Sending…" : demo ? "Add local message" : "Send message"}
        </button>
      </form>
    </>
  );
}
