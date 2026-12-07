export function registerWebMcpTool(tool, lifetime = new AbortController()) {
  const modelContext = document.modelContext ?? navigator.modelContext;
  let unregister;

  if (typeof modelContext?.registerTool === "function") {
    try {
      if (typeof modelContext.unregisterTool === "function") {
        modelContext.registerTool(tool);
        unregister = () => modelContext.unregisterTool(tool.name);
      } else {
        Promise.resolve(modelContext.registerTool(tool, { signal: lifetime.signal })).catch(() => {});
      }
    } catch {
      lifetime.abort();
    }
  }

  return () => {
    lifetime.abort();
    unregister?.();
  };
}
