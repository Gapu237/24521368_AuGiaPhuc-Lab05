import { useEffect } from "react";
import { evidenceClips } from "../data/evidenceClips";

const toolName = "searchEvidenceClips";

const evidenceTool = {
  name: toolName,
  description: "Find synthetic Evidence clips by exact demo player alias, ignoring case and surrounding whitespace.",
  inputSchema: {
    type: "object",
    properties: {
      player: { type: "string", description: "Demo player alias, for example Demo Player A." }
    },
    required: ["player"],
    additionalProperties: false
  },
  annotations: { readOnlyHint: true },
  async execute(input) {
    const player = typeof input?.player === "string" ? input.player.trim().toLowerCase() : "";
    if (!player) throw new TypeError("Provide a non-empty player string.");

    const clips = evidenceClips
      .filter((clip) => clip.player.toLowerCase() === player)
      .map(({ _id, player, title, description }) => ({ _id, player, title, description }));

    return { synthetic: true, clips };
  }
};

export function useEvidenceMcp() {
  useEffect(() => {
    const modelContext = document.modelContext ?? navigator.modelContext;
    if (typeof modelContext?.registerTool !== "function") return;

    // Older Navigator implementations remove a synchronous registration by name.
    if (typeof modelContext.unregisterTool === "function") {
      try {
        modelContext.registerTool(evidenceTool);
      } catch {
        return;
      }
      return () => modelContext.unregisterTool(toolName);
    }

    const lifetime = new AbortController();
    try {
      // The current API accepts a registration signal and may return a Promise.
      Promise.resolve(modelContext.registerTool(evidenceTool, { signal: lifetime.signal })).catch(() => {});
    } catch {
      lifetime.abort();
      return;
    }

    return () => lifetime.abort();
  }, []);
}
