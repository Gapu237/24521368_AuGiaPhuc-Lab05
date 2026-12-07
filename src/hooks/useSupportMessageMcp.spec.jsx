// @vitest-environment jsdom
import { StrictMode, act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useSupportMessageMcp } from "./useSupportMessageMcp";

const input = { roomId: "reels", message: "Example support message\nSecond line." };
const response = { _id: "saved-message", senderName: "Test sender", text: input.message };
const toolName = "sendSupportMessage";

function ToolOwner({ user, onSent }) {
  useSupportMessageMcp(user, onSent);
  return null;
}

describe("sendSupportMessage with controlled WebMCP and Firebase mocks", () => {
  let root;
  let confirm;
  let user;
  let onSent;
  let fetch;
  let modelContext;

  beforeEach(() => {
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
    root = createRoot(document.createElement("div"));
    confirm = vi.spyOn(window, "confirm").mockReturnValue(true);
    user = { getIdToken: vi.fn().mockResolvedValue("test-id-token") };
    onSent = vi.fn();
    fetch = vi.fn(async () => Response.json(response, { status: 201 }));
    vi.stubGlobal("fetch", fetch);
    modelContext = { registerTool: vi.fn(), unregisterTool: vi.fn() };
    Object.defineProperty(navigator, "modelContext", { configurable: true, value: modelContext });
  });

  afterEach(() => {
    if (root) act(() => root.unmount());
    delete navigator.modelContext;
    delete document.modelContext;
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  function render({ currentUser = user, strict = false } = {}) {
    const owner = <ToolOwner user={currentUser} onSent={onSent} />;
    act(() => root.render(strict ? <StrictMode>{owner}</StrictMode> : owner));
    return modelContext.registerTool.mock.lastCall?.[0];
  }

  function unmount() {
    act(() => root.unmount());
    root = null;
  }

  function expectNoRequest() {
    expect(user.getIdToken).not.toHaveBeenCalled();
    expect(fetch).not.toHaveBeenCalled();
  }

  const consentClient = { requestUserInteraction: async (callback) => callback() };

  it("waits for explicit human approval of the exact room and message before obtaining a token or sending", async () => {
    const { execute } = render();
    let prompt;
    let finish;
    const client = {
      requestUserInteraction: vi.fn((callback) => {
        prompt = callback;
        return new Promise((resolve) => { finish = resolve; });
      })
    };
    const result = execute({ ...input, message: `  ${input.message}  ` }, client);
    expectNoRequest();
    expect(confirm).not.toHaveBeenCalled();
    expect(client.requestUserInteraction).toHaveBeenCalledTimes(1);

    const decision = await prompt();
    expect(confirm).toHaveBeenCalledExactlyOnceWith(`Send this message to public room "reels"?\n\n${input.message}`);
    expectNoRequest();
    finish(decision);

    await expect(result).resolves.toEqual({ status: "sent", messageId: response._id });
    expect(user.getIdToken).toHaveBeenCalledTimes(1);
    expect(fetch).toHaveBeenCalledExactlyOnceWith("/api/v2/rooms/reels/messages", expect.objectContaining({
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer test-id-token" },
      body: JSON.stringify({ text: input.message }),
      signal: expect.anything()
    }));
    expect(onSent).toHaveBeenCalledExactlyOnceWith("reels", response);
  });

  it("sends nothing when the human rejects, or when the host rejects or supplies approval without a dialog", async () => {
    const { execute } = render();
    confirm.mockReturnValueOnce(false);
    for (const client of [
      consentClient,
      { requestUserInteraction: async () => { throw new DOMException("Cancelled", "AbortError"); } },
      { requestUserInteraction: async () => null },
      { requestUserInteraction: async () => true }
    ]) {
      await expect(execute(input, client)).resolves.toEqual({ status: "cancelled" });
    }
    expectNoRequest();
  });

  it("fails closed when the current WebMCP invocation exposes only a signal", async () => {
    const { execute } = render();
    await expect(execute(input, { signal: new AbortController().signal }))
      .resolves.toMatchObject({ status: "confirmation_unavailable" });
    expect(confirm).not.toHaveBeenCalled();
    expectNoRequest();
  });

  it("does not prompt or send without a live signed-in user", async () => {
    const { execute } = render({ currentUser: null });
    const requestUserInteraction = vi.fn();
    await expect(execute(input, { requestUserInteraction })).resolves.toMatchObject({ status: "authentication_required" });
    expect(requestUserInteraction).not.toHaveBeenCalled();
    expectNoRequest();
  });

  it("rejects invalid rooms, blank, nonstring, and overlength messages before prompting", async () => {
    const { execute } = render();
    const requestUserInteraction = vi.fn();
    for (const value of [
      undefined, { ...input, roomId: "../reels" }, { ...input, message: "   " },
      { ...input, message: 123 }, { ...input, message: "x".repeat(501) }
    ]) {
      await expect(execute(value, { requestUserInteraction })).resolves.toMatchObject({ status: "invalid_input" });
    }
    expect(requestUserInteraction).not.toHaveBeenCalled();
    expectNoRequest();
  });

  it("cancels an approval if the owner signs out before the interaction completes", async () => {
    const { execute } = render();
    let finish;
    const attempt = execute(input, {
      requestUserInteraction: async (callback) => {
        const approved = await callback();
        await new Promise((resolve) => { finish = resolve; });
        return approved;
      }
    });
    await Promise.resolve();
    render({ currentUser: null });
    finish();
    await expect(attempt).resolves.toEqual({ status: "cancelled" });
    expectNoRequest();
  });

  it("does not post if the invocation is aborted while the token is being obtained", async () => {
    const { execute } = render();
    const invocation = new AbortController();
    let tokenReady;
    user.getIdToken.mockImplementation(() => new Promise((resolve) => { tokenReady = resolve; }));
    const attempt = execute(input, { ...consentClient, signal: invocation.signal });
    await vi.waitFor(() => expect(user.getIdToken).toHaveBeenCalledTimes(1));
    invocation.abort();
    tokenReady("test-id-token");
    await expect(attempt).resolves.toMatchObject({ status: "failed" });
    expect(fetch).not.toHaveBeenCalled();
    expect(onSent).not.toHaveBeenCalled();
  });

  it("registers a consequential write once per owner and cleans up the legacy name", () => {
    const registration = render();
    render();
    expect(registration).toMatchObject({ name: toolName, annotations: { readOnlyHint: false, consequentialHint: true } });
    expect(modelContext.registerTool).toHaveBeenCalledTimes(1);
    unmount();
    expect(modelContext.unregisterTool).toHaveBeenCalledExactlyOnceWith(toolName);
  });

  it("registers through the current API and aborts both StrictMode registrations", () => {
    const current = { registerTool: vi.fn().mockResolvedValue(undefined) };
    Object.defineProperty(document, "modelContext", { configurable: true, value: current });
    render({ strict: true });
    expect(modelContext.registerTool).not.toHaveBeenCalled();
    expect(current.registerTool).toHaveBeenCalledTimes(2);
    const [[, probe], [, mounted]] = current.registerTool.mock.calls;
    expect(probe.signal.aborted).toBe(true);
    expect(mounted.signal.aborted).toBe(false);
    unmount();
    expect(mounted.signal.aborted).toBe(true);
  });
});
