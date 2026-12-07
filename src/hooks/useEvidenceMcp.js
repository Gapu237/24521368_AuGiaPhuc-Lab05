import { useEffect } from "react";
import { evidenceClips } from "../data/evidenceClips";
import { registerWebMcpTool } from "./registerWebMcpTool";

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
  useEffect(() => registerWebMcpTool(evidenceTool), []);
}
