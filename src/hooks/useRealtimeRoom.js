import { useEffect, useEffectEvent } from "react";
import Pusher from "pusher-js";
import { getPusherConfig } from "../data/chatConfig";

export function useRealtimeRoom(roomId, onMessage) {
  const handleMessage = useEffectEvent((subscribedRoomId, message) => {
    if (subscribedRoomId === roomId) onMessage(message);
  });

  useEffect(() => {
    const config = getPusherConfig();
    if (!roomId || !config) return;

    const client = new Pusher(config.key, { cluster: config.cluster, forceTLS: true });
    const channelName = `room-${roomId}`;
    const channel = client.subscribe(channelName);
    let active = true;

    channel.bind("chat-message", (message) => {
      if (active) handleMessage(roomId, message);
    });

    return () => {
      active = false;
      channel.unbind_all();
      client.unsubscribe(channelName);
      client.disconnect();
    };
  }, [roomId]);
}
