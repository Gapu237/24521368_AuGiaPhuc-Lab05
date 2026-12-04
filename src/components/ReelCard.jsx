import { useId, useRef, useState } from "react";
import { requestReelPlayback } from "./reelPlayback";

export default function ReelCard({ reel }) {
  const videoRef = useRef(null);
  const titleId = useId();
  const countId = useId();
  const [playing, setPlaying] = useState(false);
  const [endorsed, setEndorsed] = useState(false);

  function togglePlayback() {
    const video = videoRef.current;
    if (video.paused) {
      requestReelPlayback(video);
    } else {
      video.pause();
    }
  }

  return (
    <article className="reel-card" aria-labelledby={titleId} data-playing={playing}>
      <video
        ref={videoRef}
        src={reel.src}
        aria-labelledby={titleId}
        muted
        playsInline
        loop
        preload="metadata"
        onPlaying={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
      />
      <div className="reel-caption">
        <h3 id={titleId}>{reel.title}</h3>
        <div className="reel-marquee">
          <p>{reel.description}</p>
        </div>
        <div className="reel-actions">
          <button
            type="button"
            aria-label={`${playing ? "Pause" : "Play"} ${reel.title}`}
            onClick={togglePlayback}
          >
            {playing ? "Pause" : "Play"}
          </button>
          <button
            type="button"
            aria-label={`Endorse ${reel.title}`}
            aria-describedby={countId}
            aria-pressed={endorsed}
            onClick={() => setEndorsed((previous) => !previous)}
          >
            Endorse
          </button>
          <span id={countId}>Local demo count: {endorsed ? 1 : 0}</span>
        </div>
      </div>
    </article>
  );
}
