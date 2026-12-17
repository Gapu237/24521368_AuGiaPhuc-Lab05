import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './style.css';
import { Chat } from './chat/Chat';
import { Copilot } from './webmcp/Copilot';
import { resolveMediaUrl } from './mediaUrl';
import { classifyPlayFailure, isLocalSyntheticTestModeEnabled, playFailureMessage, prepareVideoElement, releaseVideoElement } from './videoPlayback';

type PlayerTag = 'Himass' | 'TanVuu';
type Reel = { _id: string; title: string; description: string; videoUrl: string; playerTag: PlayerTag; tournamentStage: string; telemetry: { fps: number; verticalRecoilDeg: number; syncOffsetMs: number }; endorseCount: number; source?: string; verification?: { status: string }; dataMode?: 'synthetic'; testEndorseCount?: number };
type Health = { features?: { syntheticTestEndorsements?: boolean }; database?: { connected?: boolean } };
type ViteHealth = { service?: string; protocol?: number; development?: boolean; features?: { syntheticTestEndorsements?: boolean } };
const synthetic: Reel[] = [
  { _id: 'demo-himass-1', title: 'Synthetic fixture: Himass sample', description: 'Development preview only. This is not real esports evidence.', videoUrl: '/videos/himass-synthetic-60fps.mp4', playerTag: 'Himass', tournamentStage: 'Synthetic demo stage', telemetry: { fps: 60, verticalRecoilDeg: 0, syncOffsetMs: 0 }, endorseCount: 0, source: 'No source; synthetic fixture', verification: { status: 'unverified' }, dataMode: 'synthetic' },
  { _id: 'demo-tanvuu-1', title: 'Synthetic fixture: TanVuu sample', description: 'Development preview only. This is not real esports evidence.', videoUrl: '/videos/tanvuu-synthetic-60fps.mp4', playerTag: 'TanVuu', tournamentStage: 'Synthetic demo stage', telemetry: { fps: 60, verticalRecoilDeg: 0, syncOffsetMs: 0 }, endorseCount: 0, source: 'No source; synthetic fixture', verification: { status: 'unverified' }, dataMode: 'synthetic' },
  { _id: 'demo-stage-1', title: 'Synthetic fixture: stage sample', description: 'Development preview only. This is not real esports evidence.', videoUrl: '/videos/stage-synthetic-60fps.mp4', playerTag: 'Himass', tournamentStage: 'Synthetic stage two', telemetry: { fps: 60, verticalRecoilDeg: 0, syncOffsetMs: 0 }, endorseCount: 0, source: 'No source; synthetic fixture', verification: { status: 'unverified' }, dataMode: 'synthetic' },
];
const isSynthetic = (reel: Reel) => reel.dataMode === 'synthetic' || reel.source?.startsWith('Synthetic fixture') === true || reel.title.startsWith('[SYNTHETIC TEST FIXTURE]');
const displayTitle = (reel: Reel) => reel.title.replace(/^\[SYNTHETIC TEST FIXTURE\]\s*/, 'Demo reel · ');
const mediaUrl = (value: string) => resolveMediaUrl(value, window.location.origin);

function FeedCard({ reel, apiUrl, testMode, onEndorsed, onTestEndorsed }: { reel: Reel; apiUrl: string; testMode: boolean; onEndorsed: (id: string, count: number) => void; onTestEndorsed: (id: string, count: number) => void }) {
  const card = useRef<HTMLElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const manualPause = useRef(false);
  const playbackEffectActive = useRef(false);
  const [endorseError, setEndorseError] = useState('');
  const [mediaError, setMediaError] = useState('');
  const [playing, setPlaying] = useState(false);
  const [endorsed, setEndorsed] = useState(false);
  const [testEndorsed, setTestEndorsed] = useState(false);
  const syntheticFixture = isSynthetic(reel);
  const testCount = reel.testEndorseCount ?? 0;
  const resolvedVideoUrl = reel.videoUrl ? mediaUrl(reel.videoUrl) : '';

  useEffect(() => {
    const element = card.current;
    const media = video.current;
    if (!element || !media || !resolvedVideoUrl) return;
    playbackEffectActive.current = true;
    prepareVideoElement(media, resolvedVideoUrl);
    const tryAutoplay = () => {
      try {
        void Promise.resolve(media.play()).then(() => setMediaError('')).catch((error: unknown) => {
          if (!playbackEffectActive.current) return;
          const message = playFailureMessage(classifyPlayFailure(error), false);
          if (!message) return;
          media.pause();
          setMediaError(message);
        });
      } catch (error) {
        const message = playFailureMessage(classifyPlayFailure(error), false);
        if (message) setMediaError(message);
      }
    };
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && entry.intersectionRatio >= 0.65) {
        if (!manualPause.current) tryAutoplay();
      } else {
        manualPause.current = false;
        media.pause();
      }
    }, { root: card.current?.parentElement, threshold: [0, 0.65, 1] });
    observer.observe(element);
    return () => { playbackEffectActive.current = false; observer.disconnect(); releaseVideoElement(media); };
  }, [resolvedVideoUrl]);

  const togglePlayback = () => {
    const media = video.current;
    if (!media) return;
    if (media.paused) {
      manualPause.current = false;
      prepareVideoElement(media, resolvedVideoUrl);
      try {
        void Promise.resolve(media.play()).then(() => setMediaError('')).catch((error: unknown) => {
          if (!playbackEffectActive.current) return;
          const message = playFailureMessage(classifyPlayFailure(error), true);
          if (message) setMediaError(message);
        });
      } catch (error) {
        const message = playFailureMessage(classifyPlayFailure(error), true);
        if (message) setMediaError(message);
      }
    } else {
      manualPause.current = true;
      media.pause();
    }
  };
  const createVoterHash = (testOnly: boolean) => {
    const storageKey = testOnly ? 'synthetic-test-voter-hash' : 'appeal-voter-hash';
    let voterHash = localStorage.getItem(storageKey);
    if (!voterHash) {
      const bytes = crypto.getRandomValues(new Uint8Array(32));
      voterHash = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
      localStorage.setItem(storageKey, voterHash);
    }
    return voterHash;
  };
  const endorse = async (testOnly: boolean) => {
    setEndorseError('');
    try {
      const suffix = testOnly ? 'test-endorse' : 'endorse';
      const response = await fetch(`${apiUrl}/api/v2/reels/${encodeURIComponent(reel._id)}/${suffix}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ voterHash: createVoterHash(testOnly) }) });
      if (response.status === 409) { setEndorseError(testOnly ? 'This browser already recorded a test endorsement.' : 'This browser has already endorsed this reel.'); return; }
      if (!response.ok) throw new Error('The request was not saved.');
      const result = await response.json() as { endorseCount?: number; testEndorseCount?: number };
      if (testOnly && result.testEndorseCount !== undefined) { onTestEndorsed(reel._id, result.testEndorseCount); setTestEndorsed(true); }
      else if (!testOnly && result.endorseCount !== undefined) { onEndorsed(reel._id, result.endorseCount); setEndorsed(true); }
    } catch { setEndorseError('The request could not be saved. Check the API connection and try again.'); }
  };

  return <article className="feed-card" ref={card} aria-label={`${syntheticFixture ? 'Synthetic demo' : reel.playerTag + ' reel'}: ${displayTitle(reel)}`}>
    {resolvedVideoUrl ? <video ref={video} className="reel-video" src={resolvedVideoUrl} playsInline muted loop preload="metadata" aria-label={`${displayTitle(reel)} synthetic demonstration video`} onPlay={() => { setPlaying(true); setMediaError(''); }} onPause={() => setPlaying(false)} onCanPlay={() => setMediaError('')} onError={(event) => { const code = event.currentTarget.error?.code; if (code === MediaError.MEDIA_ERR_ABORTED) return; setMediaError(code === MediaError.MEDIA_ERR_SRC_NOT_SUPPORTED ? 'This browser cannot decode this video format or the video URL is invalid.' : code === MediaError.MEDIA_ERR_DECODE ? 'The browser could not decode this MP4 video.' : `Video could not load from ${resolvedVideoUrl}`); }} /> : <div className="video-placeholder"><span>VIDEO SOURCE NOT PROVIDED</span><small>{reel.dataMode === 'synthetic' ? 'Offline synthetic preview has no local video' : 'Video URL missing from this record'}</small></div>}
    <div className="shade" aria-hidden="true" />
    {resolvedVideoUrl && <button className="play-toggle" type="button" onClick={togglePlayback} aria-label={playing ? 'Pause demonstration video' : 'Play demonstration video'} aria-pressed={playing}>{playing ? 'Pause video' : 'Play video'}</button>}
    {mediaError && <p className="media-error" role="alert">{mediaError}</p>}
    <div className="telemetry telemetry-overlay" aria-label="Synthetic telemetry demonstration"><span>{reel.telemetry.fps} <small>FPS</small></span><span>{reel.telemetry.verticalRecoilDeg}° <small>VERTICAL RECOIL</small></span><span>{reel.telemetry.syncOffsetMs} ms <small>SYNC OFFSET</small></span></div>
    <div className="feed-content"><p className="eyebrow">{syntheticFixture ? 'SYNTHETIC DEMO · NOT EVIDENCE' : `PLAYER · ${reel.playerTag}`}</p><h2>{displayTitle(reel)}</h2><p>{reel.description}</p><div className="verification">{syntheticFixture ? 'SYNTHETIC · NOT VERIFIED' : `SOURCE STATUS · ${reel.verification?.status ?? 'unverified'}`}</div><div className="source">Source: {reel.source || 'Not provided'}</div>
      {syntheticFixture ? <><div className="test-count" role="status">TEST ENDORSEMENTS · {testCount} · NOT COMMUNITY SUPPORT</div><button className="endorse test-endorse" type="button" aria-pressed={testEndorsed} disabled={!testMode || testEndorsed} onClick={() => void endorse(true)}>{!testMode ? 'Local test mode off' : testEndorsed ? 'Test recorded' : 'Record test endorsement'}</button>{testMode && <span className="demo-note">Local development only. Stored separately from community counts.</span>}</> : <><div className="community-count">Community endorsements · {reel.endorseCount}</div><button className="endorse" type="button" aria-pressed={endorsed} disabled={endorsed} onClick={() => void endorse(false)}>{endorsed ? 'Endorsed' : 'Endorse'}</button></>}
      {endorseError && <p role="status" className="error-text">{endorseError}</p>}
    </div><div className="marquee" aria-hidden="true"><span>COMMUNITY · CONTEXT · CARE&nbsp;&nbsp; ✳ &nbsp;&nbsp; COMMUNITY · CONTEXT · CARE&nbsp;&nbsp; ✳ &nbsp;&nbsp;</span></div>
  </article>;
}

function App() {
  const apiUrl = import.meta.env.VITE_API_URL || (import.meta.env.DEV ? 'http://localhost:4000' : window.location.origin);
  const [view, setView] = useState<'reels' | 'copilot' | 'chat'>('reels');
  const [reels, setReels] = useState<Reel[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [player, setPlayer] = useState<'all' | PlayerTag>('all');
  const [stage, setStage] = useState('all');
  const [demo, setDemo] = useState(false);
  const [apiOnline, setApiOnline] = useState(false);
  const [backendTestMode, setBackendTestMode] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    const load = async () => {
      setLoading(true); setError(''); setApiOnline(false); setBackendTestMode(false);
      try {
        const viteResponse = import.meta.env.DEV ? await fetch('/__lab5/health', { signal: controller.signal }) : null;
        const viteHealth = viteResponse?.ok && viteResponse.headers.get('content-type')?.includes('application/json') ? await viteResponse.json() as ViteHealth : {};
        const health = await fetch(`${apiUrl}/api/health`, { signal: controller.signal });
        if (!health.ok) throw new Error('API health check failed');
        const healthData = await health.json() as Health;
        setApiOnline(true);
        if (healthData.database?.connected !== true) throw new Error('MongoDB is not connected. Configure the backend, or use the local synthetic preview.');
        const response = await fetch(`${apiUrl}/api/v2/reels`, { signal: controller.signal });
        if (!response.ok) throw new Error(`Reels request failed (${response.status})`);
        const data = await response.json() as { items: Reel[] };
        const testEnabled = isLocalSyntheticTestModeEnabled({
          viteDevelopment: import.meta.env.DEV,
          viteFlag: import.meta.env.VITE_ENABLE_SYNTHETIC_TEST_ENDORSEMENTS,
          viteServerFlag: viteHealth.service === 'uit-s3t-lab5-vite' && viteHealth.protocol === 1 && viteHealth.development === true && viteHealth.features?.syntheticTestEndorsements === true,
          backendFlag: healthData.features?.syntheticTestEndorsements === true && healthData.database?.connected === true,
        });
        if (testEnabled) {
          const syntheticItems = data.items.filter(isSynthetic);
          await Promise.all(syntheticItems.map(async (reel) => {
            const countResponse = await fetch(`${apiUrl}/api/v2/reels/${encodeURIComponent(reel._id)}/test-endorsements`, { signal: controller.signal });
            if (countResponse.ok) reel.testEndorseCount = (await countResponse.json() as { testEndorseCount: number }).testEndorseCount;
          }));
        }
        setBackendTestMode(testEnabled);
        setReels(data.items);
      } catch (cause) {
        if (controller.signal.aborted) return;
        setReels([]);
        setError(cause instanceof Error ? cause.message : 'Unable to load reels');
      } finally { if (!controller.signal.aborted) setLoading(false); }
    };
    void load();
    return () => controller.abort();
  }, [apiUrl]);

  const stages = useMemo(() => [...new Set(reels.map((reel) => reel.tournamentStage))].sort(), [reels]);
  const filtered = useMemo(() => reels.filter((reel) => (player === 'all' || reel.playerTag === player) && (stage === 'all' || reel.tournamentStage === stage)), [reels, player, stage]);
  const updateCount = (id: string, endorseCount: number) => setReels((current) => current.map((reel) => reel._id === id ? { ...reel, endorseCount } : reel));
  const updateTestCount = (id: string, testEndorseCount: number) => setReels((current) => current.map((reel) => reel._id === id ? { ...reel, testEndorseCount } : reel));
  const demoActive = import.meta.env.DEV && demo && !!error && !loading;
  const displayed = demoActive ? synthetic.filter((reel) => (player === 'all' || reel.playerTag === player) && (stage === 'all' || stage.startsWith('Synthetic') && reel.tournamentStage === stage)) : filtered;
  const stagesShown = demoActive ? [...new Set(synthetic.map((reel) => reel.tournamentStage))] : stages;

  return <main className="app"><header className="topbar"><a className="brand" href="#top" aria-label="Justice for Himass Tan Vuu home">J<span>·</span>H</a><div><p className="eyebrow">COMMUNITY TELEMETRY PROJECT</p><h1 id="top">#JusticeForHimassTanVuu</h1></div><span className={`api-pill ${apiOnline ? 'is-online' : ''}`} role="status">{apiOnline ? 'API CONNECTED' : loading ? 'CONNECTING' : 'API OFFLINE'}</span></header>
    <nav className="app-nav" aria-label="Homework views"><button aria-pressed={view === 'reels'} onClick={() => setView('reels')}>HW1 Reels</button><button aria-pressed={view === 'copilot'} onClick={() => setView('copilot')}>HW2 Copilot</button><button aria-pressed={view === 'chat'} onClick={() => setView('chat')}>HW3 Chat</button></nav>{view === 'chat' ? <Chat apiUrl={apiUrl} /> : view === 'copilot' ? <Copilot apiUrl={apiUrl} /> : <><section className="controls" aria-label="Filter reels"><label>Player <select value={player} onChange={(event) => setPlayer(event.target.value as 'all' | PlayerTag)}><option value="all">All players</option><option value="Himass">Himass</option><option value="TanVuu">TanVuu</option></select></label><label>Stage <select value={stage} onChange={(event) => setStage(event.target.value)}><option value="all">All stages</option>{stagesShown.map((item) => <option key={item} value={item}>{item}</option>)}</select></label>{import.meta.env.DEV && <button type="button" className="demo-toggle" aria-pressed={demo} onClick={() => setDemo((value) => !value)}>Synthetic preview {demo ? 'on' : 'off'}</button>}{backendTestMode && <span className="test-mode-pill" role="status">LOCAL TEST VOTES · NOT SUPPORT</span>}{import.meta.env.DEV && import.meta.env.VITE_ENABLE_SYNTHETIC_TEST_ENDORSEMENTS === 'true' && !backendTestMode && <span className="test-mode-warning" role="status">Local test mode unavailable: confirm dev flags and MongoDB connection.</span>}</section>
    {loading && <p className="state" role="status">Loading reels...</p>}{error && <section className="state error" role="alert"><h2>Reels unavailable</h2><p>{error}</p><p>Verified source material has not been supplied. No real match data is shown.</p></section>}
    {!loading && !error && filtered.length === 0 && !demoActive && <p className="state">No reels match these filters.</p>}
    {demoActive && <p className="demo-banner" role="status">DEVELOPMENT PREVIEW — all cards below are synthetic, unverified fixtures. Endorsements are disabled.</p>}
    {!loading && displayed.length > 0 && <section className="feed" aria-label="Vertical reels feed">{displayed.map((reel) => <FeedCard key={reel._id} reel={reel} apiUrl={apiUrl} testMode={apiOnline && backendTestMode && isSynthetic(reel) && !demoActive} onEndorsed={updateCount} onTestEndorsed={updateTestCount} />)}</section>}
    </>}<footer className="site-footer">TRANSPARENCY FIRST · VERIFIED SOURCE MATERIAL HAS NOT BEEN PROVIDED</footer></main>;
}
createRoot(document.getElementById('root')!).render(<React.StrictMode><App /></React.StrictMode>);
