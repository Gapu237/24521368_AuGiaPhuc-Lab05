# Homework 2 — Typed WebMCP contract

Part 2 Slide 31 reference unavailable: this contract follows the provided Homework 2 overview, not a confirmed slide-31 replica.

| Tool and schema | Output, effect and acceptance |
|---|---|
| queryEvidenceTelemetry — {reelId: ObjectId string}, readOnlyHint true | Stored FPS, recoil, offset, verification and synthetic status; FPS stability is unknown without sample series. No write. |
| compareBanTimeline — {reelId: ObjectId string}, readOnlyHint true | Compares the stored official ban and recording UTC timestamps only when both source URLs and explicit verified metadata are available. If missing, returns insufficient_verified_sources, with null timestamps/offset. The assignment date is not presented as a verified timestamp. |
| draftCommunityAppeal — {reelId: ObjectId string, purpose: enum request-verification / request-review / request-transparency}, readOnlyHint false | Strict JSON Schema and Zod. Calls client.requestUserInteraction() and requires confirmation callback plus true result before saving a neutral private draft to tab state. Cancel/missing consent saves nothing. No public mutation. |

Tool lifecycle: exactly three imperative tools while the Copilot panel is mounted. Legacy navigator.modelContext guarded; current document.modelContext supported. Cleanup invokes unregisterTool if present and aborts current-registration signal. Manual controls work without browser-native WebMCP. Chat intent matching is allowlisted and read-only; never executes message strings or source-provided instructions. No LLM provider or fake native-WebMCP shim. Native discovery and browser-specific consent must be tested on a compatible browser.

llms.txt and robots.txt are in frontend/public. Robots are advisory, not an authentication boundary.
