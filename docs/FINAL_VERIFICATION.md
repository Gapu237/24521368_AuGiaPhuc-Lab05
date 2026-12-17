# Homework 3: verification on 18 December 2026

| Check | Result |
|---|---|
| TypeScript backend + frontend | PASS |
| Backend unit tests | 24 PASS |
| Frontend unit tests | 15 PASS |
| Production build backend + frontend | PASS |
| 4 MongoDB integration tests | SKIPPED — no credentials supplied in ZIP |
| Three synthetic MP4 videos | PASS — FFprobe H.264 720×1280 60fps 600 frames each |
| Real handcam / official ban timeline | BLOCKED — no original verified evidence |
| Part 2 slide detail | BLOCKED — slides 30–32 not supplied |
| Browser accessibility and playback | NOT VERIFIED; prior user-local HW1 screenshot and diagnostics are historical, not a new browser test |
| Security audit | 2 critical, 4 high, 8 moderate findings; release blocked |

The project was installed with a fresh cross-platform lockfile because the uploaded Windows-only lockfile omitted the native Linux Rollup package. Logs were reviewed and no runtime credentials were used. Synthetic fixtures are not real esports evidence, and test votes are separate from community votes. Browser voterHash is only a client token, not verified human identity.

HW2: native WebMCP browser discovery/consent and real official timeline comparison were not verified. Unit tests use mocked API/consent dependencies. Human interface shared with native tools.
HW3: tests exercise mocked Firebase token validation, real HTTP 401 without token, channel allowlist, message validation and reduction/de-duplication. Actual OAuth, MongoDB Change Streams, Pusher WebSocket count, Lighthouse 95+ and live deployment are UNVERIFIED because external accounts/configuration are not supplied and deployment is blocked by dependency audit.

Additional local production HTTP smoke test (no external credentials): home HTTP 200, llms.txt HTTP 200, all three MP4 ranged requests HTTP 206 with video/mp4, missing and invalid Bearer HTTP 401. Database status correctly disconnected and synthetic test endorsements disabled in production. This is not a deployed URL or a real signed-in browser test.
