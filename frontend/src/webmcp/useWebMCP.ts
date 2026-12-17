import { useEffect, useState } from 'react';
import type { Tool, ToolClient } from './core';

type ModelContext = {
  registerTool: (tool: Tool, options?: { signal: AbortSignal }) => void | Promise<void>;
  unregisterTool?: (name: string) => void;
  waitForToolsUntil?: (promise: Promise<unknown>) => void;
};
export function useWebMCP(tools: Tool[]) {
  const [status, setStatus] = useState('Manual interface available');
  useEffect(() => {
    // Slide 31 requires the legacy navigator guard. Current Chrome also exposes document.modelContext.
    const modern = (document as Document & { modelContext?: ModelContext }).modelContext;
    const legacy = 'modelContext' in navigator ? (navigator as Navigator & { modelContext?: ModelContext }).modelContext : undefined;
    const context = modern ?? legacy;
    if (!context || typeof context.registerTool !== 'function') { setStatus('WebMCP unavailable — use manual mode'); return; }
    const controller = new AbortController();
    const registered = new Set<string>();
    const safeUnregister = (name: string) => { try { context.unregisterTool?.(name); } catch { /* already removed */ } };
    const register = async () => {
      try {
        for (const tool of tools) {
          if (controller.signal.aborted) return;
          const registration = context.registerTool({ ...tool, execute: async (raw: unknown, client?: ToolClient) => {
            if (controller.signal.aborted) throw new Error('Tool registration ended.');
            return tool.execute(raw, client);
          } }, { signal: controller.signal });
          registered.add(tool.name);
          await registration;
          if (controller.signal.aborted) return;
        }
        if (!controller.signal.aborted) setStatus('3 native WebMCP tools registered');
      } catch { if (!controller.signal.aborted) { controller.abort(); for (const name of registered) safeUnregister(name); setStatus('WebMCP registration failed — manual mode'); } }
    };
    const pending = register();
    context.waitForToolsUntil?.(pending);
    return () => { controller.abort(); for (const name of registered) safeUnregister(name); };
  }, [tools]);
  return status;
}
