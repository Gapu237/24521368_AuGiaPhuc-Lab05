import { useEffect, useRef } from "react";
import { demoReels } from "../data/demoReels";
import ReelCard from "./ReelCard";
import { observeReels } from "./reelPlayback";

export default function ReelsSection() {
  const feedRef = useRef(null);

  useEffect(() => observeReels(feedRef.current.querySelectorAll("video")), []);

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
      <p id="reels-instructions">
        Synthetic, silent demo videos. Scroll or focus the feed and use the Up and Down arrows.
      </p>
      <div
        ref={feedRef}
        className="reels-feed"
        role="region"
        aria-label="Demo reels feed"
        aria-describedby="reels-instructions"
        tabIndex={0}
        onKeyDown={scrollWithKeyboard}
      >
        {demoReels.map((reel) => <ReelCard key={reel.id} reel={reel} />)}
      </div>
    </div>
  );
}
