// @vitest-environment jsdom
import { StrictMode, act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import EvidenceSection from "../components/EvidenceSection";
import { evidenceClips } from "../data/evidenceClips";

const toolName = "searchEvidenceClips";

function mockLegacyContext() {
  const tools = new Map();
  return {
    tools,
    registerTool: vi.fn((tool) => {
      if (tools.has(tool.name)) throw new Error("Duplicate registration");
      tools.set(tool.name, tool);
    }),
    unregisterTool: vi.fn((name) => tools.delete(name))
  };
}

function mockCurrentContext() {
  const tools = new Map();
  return {
    tools,
    registerTool: vi.fn((tool, { signal }) => {
      if (tools.has(tool.name)) return Promise.reject(new Error("Duplicate registration"));
      tools.set(tool.name, tool);
      signal.addEventListener("abort", () => tools.delete(tool.name), { once: true });
      return Promise.resolve();
    })
  };
}

function exposeModelContext(owner, modelContext) {
  Object.defineProperty(owner, "modelContext", { configurable: true, value: modelContext });
}

describe("Evidence WebMCP with mocked browser APIs", () => {
  let root;
  let container;

  beforeEach(() => {
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
    container = document.createElement("div");
    root = createRoot(container);
  });

  afterEach(() => {
    if (root) act(() => root.unmount());
    delete document.modelContext;
    delete navigator.modelContext;
    vi.unstubAllGlobals();
  });

  function render({ strict = false, theme = "dark" } = {}) {
    const content = <div data-theme={theme}><EvidenceSection clips={evidenceClips} /></div>;
    act(() => root.render(strict ? <StrictMode>{content}</StrictMode> : content));
  }

  function unmount() {
    act(() => root.unmount());
    root = null;
  }

  it("registers the named read-only tool through the Navigator API and unregisters by name", () => {
    const context = mockLegacyContext();
    exposeModelContext(navigator, context);
    render();

    expect(context.registerTool).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({
      name: toolName,
      annotations: { readOnlyHint: true },
      inputSchema: expect.objectContaining({
        properties: { player: expect.objectContaining({ type: "string" }) },
        required: ["player"],
        additionalProperties: false
      })
    }));
    unmount();
    expect(context.unregisterTool).toHaveBeenCalledExactlyOnceWith(toolName);
    expect(context.tools.size).toBe(0);
  });

  it("filters the entire synthetic dataset by player and returns only independent copies of public fields", async () => {
    const context = mockLegacyContext();
    exposeModelContext(navigator, context);
    render();
    const { execute } = context.tools.get(toolName);

    const expected = evidenceClips.filter(({ player }) => player === "Demo Player A");
    const result = await execute({ player: "  DEMO PLAYER a  " });
    expect(result).toEqual({ synthetic: true, clips: expected });
    expect(result.clips.map(({ _id }) => _id)).toContain("demo-clip-17");
    expect(Object.keys(result.clips[0]).sort()).toEqual(["_id", "description", "player", "title"]);
    result.clips[0].title = "Changed by the caller";
    expect(await execute({ player: "Demo Player A" })).toEqual({ synthetic: true, clips: expected });
    expect(await execute({ player: "Unknown player" })).toEqual({ synthetic: true, clips: [] });
    await expect(execute({ player: " " })).rejects.toThrow("non-empty player string");
    await expect(execute({ player: 12 })).rejects.toThrow("non-empty player string");
    await expect(execute()).rejects.toThrow("non-empty player string");
  });

  it("keeps one registration during pagination and theme re-renders", () => {
    const context = mockLegacyContext();
    exposeModelContext(navigator, context);
    render();
    act(() => container.querySelector('[aria-label="Next evidence page"]').click());
    render({ theme: "light" });

    expect(container.querySelector("[aria-live]").textContent).toBe("Page 2 of 4");
    expect(context.registerTool).toHaveBeenCalledTimes(1);
    expect(context.unregisterTool).not.toHaveBeenCalled();
  });

  it("does not keep duplicate Navigator tools after the StrictMode probe", () => {
    const context = mockLegacyContext();
    exposeModelContext(navigator, context);
    render({ strict: true });

    expect(context.registerTool).toHaveBeenCalledTimes(2);
    expect(context.unregisterTool).toHaveBeenCalledTimes(1);
    expect(context.tools.size).toBe(1);
    unmount();
    expect(context.unregisterTool).toHaveBeenCalledTimes(2);
    expect(context.tools.size).toBe(0);
  });

  it("registers through the current Document API and aborts both lifetimes in StrictMode", () => {
    const current = mockCurrentContext();
    const legacy = mockLegacyContext();
    exposeModelContext(document, current);
    exposeModelContext(navigator, legacy);
    render({ strict: true });

    expect(legacy.registerTool).not.toHaveBeenCalled();
    expect(current.registerTool).toHaveBeenCalledTimes(2);
    const [probe, mounted] = current.registerTool.mock.calls.map(([, options]) => options.signal);
    expect(probe.aborted).toBe(true);
    expect(mounted.aborted).toBe(false);
    expect(current.tools.size).toBe(1);
    unmount();
    expect(mounted.aborted).toBe(true);
    expect(current.tools.size).toBe(0);
  });

  it("absorbs asynchronous registration rejection without breaking Evidence", async () => {
    const registerTool = vi.fn().mockRejectedValue(new Error("Registration denied"));
    exposeModelContext(document, { registerTool });
    await act(async () => render());
    expect(container.querySelectorAll(".evidence-card")).toHaveLength(6);
    unmount();
    expect(registerTool.mock.calls[0][1].signal.aborted).toBe(true);
  });

  it("does not remove a legacy tool if its own registration fails", () => {
    const registerTool = vi.fn(() => { throw new Error("Already registered"); });
    const unregisterTool = vi.fn();
    exposeModelContext(navigator, { registerTool, unregisterTool });
    render();
    unmount();
    expect(unregisterTool).not.toHaveBeenCalled();
  });

  it("renders and paginates Evidence when neither API is available", () => {
    render();
    expect(container.querySelectorAll(".evidence-card")).toHaveLength(6);
    act(() => container.querySelector('[aria-label="Next evidence page"]').click());
    expect(container.querySelector("[aria-live]").textContent).toBe("Page 2 of 4");
    unmount();
  });
});
