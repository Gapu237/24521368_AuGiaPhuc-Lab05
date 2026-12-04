import { useId, useRef, useState } from "react";
import { endorseReel } from "../data/reelsApi";
import { requestReelPlayback } from "./reelPlayback";

export default function ReelCard({ reel, storedReel, loadingEndorsements }) {
  const videoRef = useRef(null);
  const titleId = useId();
  const countId = useId();
  const [playing, setPlaying] = useState(false);
  const [updatedCount, setUpdatedCount] = useState(null);
  const [isEndorsing, setIsEndorsing] = useState(false);
  const [endorseError, setEndorseError] = useState("");
  const count = updatedCount ?? storedReel?.endorsements;

  async function handleEndorse() {
    if (!storedReel || isEndorsing) return;

    setIsEndorsing(true);
    setEndorseError("");
    try {
      setUpdatedCount(await endorseReel(storedReel._id));
    } catch (error) {
      setEndorseError(`${error.message} Reload to check the saved count before retrying.`);
    } finally {
      setIsEndorsing(false);
    }
  }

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
        src={`${import.meta.env.BASE_URL}reels/${reel.videoFile}`}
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
            disabled={!storedReel || isEndorsing}
            onClick={handleEndorse}
          >
            {isEndorsing ? "Saving…" : "Endorse"}
          </button>
          <span id={countId} aria-live="polite">
            {loadingEndorsements
              ? "Loading endorsements…"
              : `Endorsements: ${count ?? "unavailable"}`}
          </span>
        </div>
        {endorseError && <p className="reel-endorse-error" role="status">{endorseError}</p>}
      </div>
    </article>
  );
}
