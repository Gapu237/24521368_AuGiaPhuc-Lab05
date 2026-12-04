import { useEffect, useRef, useState } from "react";
import { demoReels } from "../data/demoReels";
import { loadReels } from "../data/reelsApi";
import ReelCard from "./ReelCard";
import { observeReels } from "./reelPlayback";

export default function ReelsSection() {
  const feedRef = useRef(null);
  const [reels, setReels] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [loadAttempt, setLoadAttempt] = useState(0);

  useEffect(() => observeReels(feedRef.current.querySelectorAll("video")), []);

  useEffect(() => {
    const controller = new AbortController();

    loadReels(controller.signal).then((records) => {
      if (!controller.signal.aborted) setReels(records);
    }).catch((error) => {
      if (!controller.signal.aborted) setLoadError(error.message);
    });

    return () => controller.abort();
  }, [loadAttempt]);

  function retryLoad() {
    setReels(null);
    setLoadError("");
    setLoadAttempt((previous) => previous + 1);
  }

  const missingDemoReel = reels && demoReels.some(({ id }) => !reels.some(({ slug }) => slug === id));
  const endorsementNotice = loadError || (missingDemoReel && "Some demo reels need to be seeded.");

  function scrollWithKeyboard(event) {
    if (event.target !== event.currentTarget) return;

    const feed = event.currentTarget;
    switch (event.key) {
      case "ArrowUp":
      case "PageUp":
        event.preventDefault();
        feed.scrollBy({ top: -feed.clientHeight, behavior: "instant" });
        break;
      case "ArrowDown":
      case "PageDown":
        event.preventDefault();
        feed.scrollBy({ top: feed.clientHeight, behavior: "instant" });
        break;
    }
  }

  return (
    <div className="reels-section">
      <div className="reels-info">
        <p id="reels-instructions">
          Synthetic, silent demo videos. Scroll or focus the feed and use the Up and Down arrows.
        </p>
        {endorsementNotice && (
          <div className="reels-load-error">
            <p role="status">{endorsementNotice}</p>
            <button type="button" onClick={retryLoad}>Retry endorsements</button>
          </div>
        )}
      </div>
      <div
        ref={feedRef}
        className="reels-feed"
        role="region"
        aria-label="Demo reels feed"
        aria-describedby="reels-instructions"
        tabIndex={0}
        onKeyDown={scrollWithKeyboard}
      >
        {demoReels.map((reel) => (
          <ReelCard
            key={reel.id}
            reel={reel}
            storedReel={reels?.find(({ slug }) => slug === reel.id)}
            loadingEndorsements={reels === null && !loadError}
          />
        ))}
      </div>
    </div>
  );
}
