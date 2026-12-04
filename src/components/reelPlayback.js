export const REEL_VISIBILITY_THRESHOLD = 0.75;

export async function requestReelPlayback(video) {
  try {
    await video.play();
  } catch {
    // Autoplay restrictions and interrupted requests leave playback manual.
  }
}

export function observeReels(videos, Observer = globalThis.IntersectionObserver) {
  let activeVideo = null;
  let disposed = false;
  const visibleVideos = new Set();

  function pauseOffscreenVideo(event) {
    if (event.currentTarget !== activeVideo) {
      event.currentTarget.pause();
    }
  }

  const observer = Observer && new Observer((entries) => {
    if (disposed) return;

    for (const entry of entries) {
      if (entry.isIntersecting && entry.intersectionRatio >= REEL_VISIBILITY_THRESHOLD) {
        visibleVideos.add(entry.target);
      } else {
        visibleVideos.delete(entry.target);
      }
    }

    // Process the whole batch before playing so rapid scrolls can skip a reel.
    const nextVideo = visibleVideos.values().next().value ?? null;
    if (nextVideo === activeVideo) return;

    activeVideo?.pause();
    activeVideo = nextVideo;
    if (activeVideo) requestReelPlayback(activeVideo);
  }, { threshold: REEL_VISIBILITY_THRESHOLD });

  if (observer) {
    for (const video of videos) {
      video.addEventListener("play", pauseOffscreenVideo);
      observer.observe(video);
    }
  }

  return () => {
    disposed = true;
    observer?.disconnect();
    for (const video of videos) {
      video.removeEventListener("play", pauseOffscreenVideo);
      video.pause();
    }
  };
}
