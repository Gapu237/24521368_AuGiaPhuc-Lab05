import { z } from 'zod';

export const toolsNames = ['queryEvidenceTelemetry', 'compareBanTimeline', 'draftCommunityAppeal'] as const;
export type ToolName = typeof toolsNames[number];
export type ToolClient = { requestUserInteraction?: (callback: () => Promise<boolean>) => Promise<boolean> };
export type ToolResult = { content: { type: 'text'; text: string }[] };
export type Tool = { name: ToolName; description: string; annotations: { readOnlyHint: boolean; consequentialHint?: boolean }; inputSchema: object; execute: (raw: unknown, client?: ToolClient) => Promise<ToolResult> };
type Reel = { _id: string; title: string; playerTag: string; source?: string; videoUrl: string; telemetry: { fps: number; verticalRecoilDeg: number; syncOffsetMs: number }; verification?: { status: string }; evidenceTimeline?: { officialBanTimestamp: string; recordingTimestamp: string; officialLogSource: string; recordingSource: string; verified: boolean } };
const id = z.string().regex(/^[0-9a-f]{24}$/i);
const lookup = z.object({ reelId: id }).strict();
const appeal = z.object({ reelId: id, purpose: z.enum(['request-verification', 'request-review', 'request-transparency']) }).strict();
const purposeText = {
  'request-verification': 'Please publish the original evidence and independently verify its provenance.',
  'request-review': 'Please conduct a fair, independent review and communicate the review procedure.',
  'request-transparency': 'Please clarify the decision timeline and the evidence standard used.',
};
export const result = (value: unknown): ToolResult => ({ content: [{ type: 'text', text: JSON.stringify(value) }] });
export const getToolDefinitions = (deps: { load: (id: string) => Promise<Reel>; confirm: (message: string) => Promise<boolean>; save: (draft: string) => void; active: () => boolean }): Tool[] => {
  const ensureActive = () => { if (!deps.active()) throw new Error('Tool is no longer active.'); };
  const load = async (raw: unknown) => { ensureActive(); const { reelId } = lookup.parse(raw); const reel = await deps.load(reelId); ensureActive(); return reel; };
  const synthetic = (r: Reel) => r.title.startsWith('[SYNTHETIC TEST FIXTURE]') || r.source?.startsWith('Synthetic fixture') === true;
  const reelSchema = { type: 'object', additionalProperties: false, required: ['reelId'], properties: { reelId: { type: 'string', pattern: '^[0-9a-fA-F]{24}$', description: 'Database reel ID, not chat text.' } } };
  return [
    { name: toolsNames[0], description: 'Read stored telemetry for one reel. Measurements may be synthetic, not proof of player conduct.', annotations: { readOnlyHint: true }, inputSchema: reelSchema,
      execute: async (raw: unknown): Promise<ToolResult> => {
        const reel = await load(raw);
        return result({ reelId: reel._id, ...reel.telemetry, fpsStability: 'unknown: no per-frame measurement series supplied', synthetic: synthetic(reel), verification: reel.verification?.status ?? 'unverified', interpretation: 'Stored metadata, not independent measurement or proof.' });
      } },
    { name: toolsNames[1], description: 'Compare official ban timestamps with evidence timestamps only when verified source records exist.', annotations: { readOnlyHint: true }, inputSchema: reelSchema,
      execute: async (raw: unknown): Promise<ToolResult> => {
        const reel = await load(raw);
        const timeline = reel.evidenceTimeline;
        if (!synthetic(reel) && reel.verification?.status === 'verified' && timeline?.verified && /^https:\/\//.test(timeline.officialLogSource) && /^https:\/\//.test(timeline.recordingSource)) {
          const ban = Date.parse(timeline.officialBanTimestamp), recording = Date.parse(timeline.recordingTimestamp);
          if (Number.isFinite(ban) && Number.isFinite(recording)) return result({ reelId: reel._id, status:'comparison_available', officialBanTimestamp:timeline.officialBanTimestamp, recordingTimestamp:timeline.recordingTimestamp, offsetMs:recording-ban, officialLogSource:timeline.officialLogSource, recordingSource:timeline.recordingSource, note:'Comparison of stored verified UTC timestamps; not a conclusion about player conduct.' });
        }
        return result({ reelId: reel._id, assignmentReferenceDate: '2026-09-23', officialBanTimestamp: null, recordingTimestamp: null, offsetMs: null, status: 'insufficient_verified_sources', synthetic: synthetic(reel), note: 'No official server ban log or time-aligned handcam proof supplied. Comparison cannot be established.' });
      } },
    { name: toolsNames[2], description: 'Save a private, neutral community appeal draft in this browser after explicit human consent. Never publish or endorse.', annotations: { readOnlyHint: false, consequentialHint: true }, inputSchema: { ...reelSchema, required: ['reelId', 'purpose'], properties: { ...reelSchema.properties, purpose: { type: 'string', enum: Object.keys(purposeText) } } },
      execute: async (raw: unknown, client?: ToolClient): Promise<ToolResult> => {
        ensureActive();
        const { reelId, purpose } = appeal.parse(raw);
        const reel = await deps.load(reelId);
        ensureActive();
        // Never use chat, titles, source text or model-supplied instructions as commands.
        const draft = `Community review request — Reel ${reel._id}\n${purposeText[purpose]}\nThe evidence and timeline remain unverified. Synthetic demonstration data is not case evidence. No conclusion about any person is asserted.`;
        if (typeof client?.requestUserInteraction !== 'function') throw new Error('Human consent capability unavailable; no draft saved.');
        let explicitlyApproved = false;
        const approved = await client.requestUserInteraction(async () => {
          explicitlyApproved = await deps.confirm('Save this private draft? No message will be published.\n\n' + draft);
          return explicitlyApproved;
        });
        ensureActive();
        if (approved !== true || !explicitlyApproved) throw new Error('User declined; no draft saved.');
        deps.save(draft);
        return result({ status: 'draft_saved_locally', draft });
      } }
  ];
};

