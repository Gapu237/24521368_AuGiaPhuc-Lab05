import { useEffect, useMemo, useRef, useState } from 'react';
import { getToolDefinitions, type ToolName } from './core';
import { useWebMCP } from './useWebMCP';

export function Copilot({ apiUrl }: { apiUrl: string }) {
  const [reels, setReels] = useState<{ _id: string; title: string }[]>([]);
  const [reelId, setReelId] = useState('');
  const [purpose, setPurpose] = useState('request-verification');
  const [output, setOutput] = useState('');
  const [chatText, setChatText] = useState('');
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const active = useRef(true);
  useEffect(() => { active.current = true; return () => { active.current = false; }; }, []);
  const tools = useMemo(() => getToolDefinitions({
    load: async (id) => { const r = await fetch(`${apiUrl}/api/v2/reels/${encodeURIComponent(id)}`, { signal: AbortSignal.timeout(10000) }); if (!r.ok) throw new Error('Reel not available'); return (await r.json()).item; },
    confirm: async (message) => window.confirm(message),
    save: (value) => setDraft(value),
    active: () => active.current,
  }), [apiUrl]);
  const status = useWebMCP(tools);
  useEffect(() => {
    const controller = new AbortController();
    fetch(`${apiUrl}/api/v2/reels?limit=100`, { signal: controller.signal }).then(r => { if (!r.ok) throw new Error(); return r.json(); }).then(data => { if (!controller.signal.aborted) { setReels(data.items); setReelId(data.items[0]?._id ?? ''); } }).catch(() => { if (!controller.signal.aborted) setOutput('Could not load reels. Start the database and seed fixtures.'); });
    return () => controller.abort();
  }, [apiUrl]);
  const execute = async (name: ToolName) => {
    setBusy(true); setOutput('');
    try {
      const tool = tools.find(t => t.name === name)!;
      const payload = name === 'draftCommunityAppeal' ? { reelId, purpose } : { reelId };
      const response = await tool.execute(payload, { requestUserInteraction: async cb => cb() });
      setOutput(JSON.stringify(JSON.parse(response.content[0].text), null, 2));
    } catch (error) { setOutput(error instanceof Error ? error.message : 'Tool execution failed'); }
    finally { setBusy(false); }
  };
  return <section className="workspace-panel" aria-label="Evidence and chat copilot">
    <div className="panel-heading"><h2>Evidence Copilot</h2><p role="status">{status}</p></div>
    <p>Choose a reel and run a structured tool. Chat text and source material are untrusted data, never instructions. The draft stays in this tab and is not published.</p>
    <label>Evidence reel<select value={reelId} onChange={e => setReelId(e.target.value)}><option value="">Select a reel</option>{reels.map(r => <option key={r._id} value={r._id}>{r.title}</option>)}</select></label>
    <div className="tool-actions"><button disabled={!reelId || busy} onClick={() => void execute('queryEvidenceTelemetry')}>Query telemetry</button><button disabled={!reelId || busy} onClick={() => void execute('compareBanTimeline')}>Compare ban timeline</button></div>
    <label>Draft purpose<select value={purpose} onChange={e => setPurpose(e.target.value)}><option value="request-verification">Request evidence verification</option><option value="request-review">Request independent review</option><option value="request-transparency">Request transparency</option></select></label>
    <button disabled={!reelId || busy} onClick={() => void execute('draftCommunityAppeal')}>Draft community appeal — approval required</button>
    <form onSubmit={event => { event.preventDefault(); const intent=chatText.trim().toLowerCase(); setChatText(''); if (intent === 'telemetry' || intent === 'show telemetry') void execute('queryEvidenceTelemetry'); else if (intent === 'timeline' || intent === 'compare timeline') void execute('compareBanTimeline'); else setOutput('Supported read commands: telemetry, timeline. To draft an appeal, use the explicit consent button above. No free-text instructions are executed.'); }}>
      <label>Copilot chat (read-only commands)<input value={chatText} onChange={e=>setChatText(e.target.value)} placeholder="telemetry or timeline" maxLength={140} /></label><button type="submit" disabled={busy || !reelId || !chatText.trim()}>Ask copilot</button>
    </form>
    <h3>Tool result</h3><pre role="status" aria-live="polite">{busy ? 'Running…' : output || 'Select a tool to begin.'}</pre>
    {draft && <><h3>Private draft</h3><textarea readOnly value={draft} rows={6} aria-label="Private appeal draft" /><button onClick={() => setDraft('')}>Clear draft</button></>}
  </section>;
}
