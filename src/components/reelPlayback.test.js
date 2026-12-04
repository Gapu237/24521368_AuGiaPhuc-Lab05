import assert from "node:assert/strict";
import { test } from "node:test";
import { observeReels, requestReelPlayback } from "./reelPlayback.js";

class TestObserver {
  constructor(callback, options) {
    this.notify = callback;
    this.observed = [];
    this.threshold = options.threshold;
    this.disconnected = false;
  }

  observe(video) {
    this.observed.push(video);
  }

  disconnect() {
    this.disconnected = true;
  }
}

class TestVideo extends EventTarget {
  paused = true;
  playCount = 0;

  play() {
    this.playCount += 1;
    this.paused = false;
    this.dispatchEvent(new Event("play"));
    return Promise.resolve();
  }

  pause() {
    this.paused = true;
  }
}

function setup() {
  const videos = Array.from({ length: 3 }, () => new TestVideo());
  let observer;
  const stop = observeReels(videos, class extends TestObserver {
    constructor(callback, options) {
      super(callback, options);
      observer = this;
    }
  });
  return { videos, observer, stop };
}

function visibility(target, intersectionRatio) {
  return { target, intersectionRatio, isIntersecting: intersectionRatio > 0 };
}

test("plays at exactly 75% visibility and pauses below the threshold", () => {
  const { videos, observer, stop } = setup();
  const [first] = videos;
  assert.equal(observer.threshold, 0.75);
  assert.deepEqual(observer.observed, videos);

  observer.notify([visibility(first, 0.74)]);
  assert.equal(first.playCount, 0);
  observer.notify([visibility(first, 0.75)]);
  assert.equal(first.paused, false);
  observer.notify([visibility(first, 0.74)]);
  assert.equal(first.paused, true);
  stop();
});

test("rapid batched transitions pause the outgoing reel and skip intermediate playback", () => {
  const { videos, observer, stop } = setup();
  const [first, middle, last] = videos;
  observer.notify([visibility(first, 1)]);
  observer.notify([
    visibility(first, 0),
    visibility(middle, 1),
    visibility(middle, 0),
    visibility(last, 1)
  ]);

  assert.deepEqual(videos.map((video) => video.paused), [true, true, false]);
  assert.equal(middle.playCount, 0);
  stop();
});

test("blocks offscreen play events and preserves manual pause while a reel stays visible", async () => {
  const { videos, observer, stop } = setup();
  const [first, second] = videos;
  observer.notify([visibility(first, 1)]);
  first.pause();
  observer.notify([visibility(first, 0.9)]);
  await second.play();

  assert.equal(first.playCount, 1);
  assert.equal(first.paused, true);
  assert.equal(second.paused, true);
  stop();
});

test("unmount disconnects observation and pauses media even with a queued callback", () => {
  const { videos, observer, stop } = setup();
  const [first, second] = videos;
  observer.notify([visibility(first, 1)]);
  stop();
  observer.notify([visibility(second, 1)]);

  assert.equal(observer.disconnected, true);
  assert.ok(videos.every((video) => video.paused));
  assert.equal(second.playCount, 0);
});

test("handles playback rejection from either browser policy or a canceled play request", async () => {
  for (const name of ["NotAllowedError", "AbortError"]) {
    const video = {
      play() {
        return Promise.reject(new DOMException("Playback did not start", name));
      }
    };
    await assert.doesNotReject(requestReelPlayback(video));
  }
});
