// @vitest-environment jsdom
import { StrictMode, act, useState } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useRealtimeRoom } from "./useRealtimeRoom";

const { Pusher, clients } = vi.hoisted(() => {
  const clients = [];
  const Pusher = vi.fn(function () {
    const channel = { bind: vi.fn(), unbind_all: vi.fn() };
    this.subscribe = vi.fn(() => channel);
    this.unsubscribe = vi.fn();
    this.disconnect = vi.fn();
    clients.push({ client: this, channel });
  });
  return { Pusher, clients };
});
vi.mock("pusher-js", () => ({ default: Pusher }));

function Room({ roomId, onMessage, theme }) {
  const [events, setEvents] = useState(0);
  const [draft, setDraft] = useState("");
  useRealtimeRoom(roomId, (message) => {
    setEvents((count) => count + 1);
    onMessage(message);
  });

  return (
    <div data-theme={theme}>
      <button onClick={() => setDraft("typing")}>{draft || "Edit draft"}</button>
      <output>{events}</output>
    </div>
  );
}

describe("useRealtimeRoom with a mocked Pusher client", () => {
  let root;
  let container;

  beforeEach(() => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true;
    vi.stubEnv("VITE_PUSHER_KEY", "test-key");
    vi.stubEnv("VITE_PUSHER_CLUSTER", "test-cluster");
    Pusher.mockClear();
    clients.length = 0;
    container = document.createElement("div");
    root = createRoot(container);
  });

  afterEach(() => {
    if (root) act(() => root.unmount());
    vi.unstubAllEnvs();
  });

  function render(props = {}, strict = false) {
    const room = <Room roomId="general" onMessage={vi.fn()} theme="dark" {...props} />;
    act(() => root.render(strict ? <StrictMode>{room}</StrictMode> : room));
  }

  function unmount() {
    act(() => root.unmount());
    root = null;
  }

  function expectCleaned({ client, channel }, channelName) {
    expect(channel.unbind_all).toHaveBeenCalledTimes(1);
    expect(client.unsubscribe).toHaveBeenCalledExactlyOnceWith(channelName);
    expect(client.disconnect).toHaveBeenCalledTimes(1);
  }

  it("subscribes and binds chat-message, then unbinds, unsubscribes and disconnects", () => {
    render();
    const [connection] = clients;
    expect(Pusher).toHaveBeenCalledExactlyOnceWith("test-key", { cluster: "test-cluster", forceTLS: true });
    expect(connection.client.subscribe).toHaveBeenCalledExactlyOnceWith("room-general");
    expect(connection.channel.bind).toHaveBeenCalledWith("chat-message", expect.any(Function));
    expect(connection.channel.bind).toHaveBeenCalledWith("pusher:subscription_succeeded", expect.any(Function));
    unmount();
    expectCleaned(connection, "room-general");
  });

  it("closes the old room before subscribing to the next and drops late old messages", () => {
    const onMessage = vi.fn();
    render({ onMessage });
    const [first] = clients;
    const deliverOld = first.channel.bind.mock.calls[0][1];
    render({ roomId: "reels", onMessage });
    const [, second] = clients;
    expectCleaned(first, "room-general");
    expect(second.client.subscribe).toHaveBeenCalledExactlyOnceWith("room-reels");
    expect(first.client.disconnect.mock.invocationCallOrder[0]).toBeLessThan(second.client.subscribe.mock.invocationCallOrder[0]);
    act(() => deliverOld("old"));
    act(() => second.channel.bind.mock.calls[0][1]("new"));
    expect(onMessage).toHaveBeenCalledExactlyOnceWith("new");
  });

  it("delivers to the latest callback without reconnecting for typing, messages or theme changes", () => {
    const previous = vi.fn();
    const current = vi.fn();
    render({ onMessage: previous });
    const deliver = clients[0].channel.bind.mock.calls[0][1];
    act(() => container.querySelector("button").click());
    render({ onMessage: current, theme: "light" });
    act(() => deliver({ id: "m1" }));
    expect(previous).not.toHaveBeenCalled();
    expect(current).toHaveBeenCalledExactlyOnceWith({ id: "m1" });
    expect(container.querySelector("output").textContent).toBe("1");
    expect(container.querySelector("button").textContent).toBe("typing");
    expect(Pusher).toHaveBeenCalledTimes(1);
    expect(clients[0].client.disconnect).not.toHaveBeenCalled();
  });

  it("cleans the probe connection in StrictMode and releases the replacement on unmount", () => {
    render({}, true);
    expect(Pusher).toHaveBeenCalledTimes(2);
    expectCleaned(clients[0], "room-general");
    expect(clients[1].client.disconnect).not.toHaveBeenCalled();
    unmount();
    expectCleaned(clients[1], "room-general");
  });

  it("skips setup for missing configuration or room", () => {
    vi.stubEnv("VITE_PUSHER_CLUSTER", " ");
    render();
    vi.stubEnv("VITE_PUSHER_CLUSTER", "test-cluster");
    render({ roomId: "" });
    expect(Pusher).not.toHaveBeenCalled();
  });
});
