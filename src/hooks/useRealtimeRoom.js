import { useEffect, useEffectEvent } from "react";
import Pusher from "pusher-js";
import { getPusherConfig } from "../data/chatConfig";

export function useRealtimeRoom(roomId, onMessage, onSubscribed) {
  const handleMessage = useEffectEvent((subscribedRoomId, message) => {
    if (subscribedRoomId === roomId) onMessage(message);
  });
  const handleSubscription = useEffectEvent((subscribedRoomId) => {
    if (subscribedRoomId === roomId) onSubscribed?.();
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
    channel.bind("pusher:subscription_succeeded", () => {
      if (active) handleSubscription(roomId);
    });

    return () => {
      active = false;
      channel.unbind_all();
      client.unsubscribe(channelName);
      client.disconnect();
    };
  }, [roomId]);
}
