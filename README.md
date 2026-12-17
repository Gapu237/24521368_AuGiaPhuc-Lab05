# UIT S3T Lab 5 — Homework 3
**Student:** Âu Gia Phúc · **Student ID:** 24521368

This cumulative submission preserves the supplied HW1 source and its three 60 FPS synthetic MP4s. Homework 2 adds Evidence Copilot; Homework 3 adds authenticated two-room chat. These are academic prototypes, not evidence of misconduct or innocence.

## Quick start (Windows PowerShell)

Open this extracted directory in VS Code. Use Node.js 24 and npm 11 or newer.

```powershell
npm.cmd ci --ignore-scripts
if (!(Test-Path backend/.env)) { Copy-Item backend/.env.example backend/.env }
if (!(Test-Path frontend/.env)) { Copy-Item frontend/.env.example frontend/.env }
code backend/.env
```

Privately set the already configured Atlas MONGODB_URI in backend/.env. Never copy credentials into source or chat. The example comments do not provide any working credentials.

```powershell
$env:NODE_ENV = "development"
npm.cmd run seed --workspace backend
npm.cmd run demo:hw1
```

Visit http://localhost:5173. The demo command enables isolated, development-only test votes; it does not fake community endorsements. If Atlas is unavailable, start `npm.cmd run dev` and choose Synthetic preview after the database error. The preview cannot persist votes.

```powershell
npm.cmd run typecheck
npm.cmd test
npm.cmd run build
```

For real MongoDB integration tests, set MONGODB_TEST_URI privately to a different database whose name contains a distinct test/testing segment; use a replica set and least-privilege test user. The supplied tests reject an application database name. Do not run destructive tests against the app database. Four integration tests are skipped without such credentials.

## Verification and limitations (18 December 2026)

- See `docs/FINAL_VERIFICATION.md` for current test counts and requirements.
- Actual 3 MP4 files included, verified with FFprobe: H.264, 720×1280, 60/1 FPS, 600 frames each.
- No Atlas, Firebase, or Pusher secrets are included.
- No official raw handcam video, official ban log or per-frame recoil trace supplied. Synthetic clips and telemetry are clearly marked, not esports case verification.
- The three Homework summary slides were available; Part 2 slides 30–32 detailed contracts were not. Additional fields/contracts are provisional.
- **Security hold:** retain Mongoose 8 per rubric. Known critical dependency advisories remain. Do not deploy publicly until the security audit is clean or the instructor approves a compatible patched dependency architecture.


## HW2: Evidence Copilot

Select **HW2 Copilot** at the top. Choose a database-backed reel. The manual interface runs the same three typed tool implementations. The simple chat interface accepts only exact read-only commands `telemetry` and `timeline`; free-form instructions are not executed. Creating a private draft requires a separate explicit confirmation; cancel creates no draft. It stays in memory in the current tab and is never published.

For a native WebMCP demonstration, use a compatible Chromium browser with the WebMCP experiment enabled (availability varies). Select HW2 Copilot, then inspect tool discovery through a WebMCP-capable browser assistant. The app supports both the assignment's legacy `navigator.modelContext` API and the newer `document.modelContext` with AbortSignal cleanup. If neither API exists, the manual UI remains usable. No live native browser registration was verified in this environment.

Reference: [WebMCP API updates](https://developer.chrome.com/docs/ai/webmcp/updates), [WebMCP proposal](https://webmachinelearning.github.io/webmcp/docs/proposal.html). See `docs/HOMEWORK_2_CONTRACT.md`.


## HW3: real-time chat

1. Create or reuse a Firebase project. Enable Authentication → Google provider; add localhost and the eventual deployment hostname to authorized domains.
2. Register a Web app. Set the **public web config** fields in frontend/.env. Generate an Admin service account locally; use `GOOGLE_APPLICATION_CREDENTIALS` pointing to its private file, or `FIREBASE_SERVICE_ACCOUNT_JSON` via a secret environment variable, never committed.
3. Create a Pusher Channels app. Fill in the server-only APP_ID, KEY, SECRET and CLUSTER in backend/.env; put only KEY and CLUSTER in frontend/.env. Use the same app and cluster on both sides.
4. Reuse the Atlas replica-set database; allow only your current IP for local development. The service account must have access to the required app collections.
5. Start `npm.cmd run dev`, open localhost:5173 and select **HW3 Chat**. Sign in using Google. Use two browser sessions to check channel isolation, realtime delivery and history reload.
6. For the rubric, open browser DevTools → Network → WS. After Google sign-in, send 21+ messages and switch rooms; verify a single active Pusher WebSocket, no duplicate message events, and correct room isolation. On mobile resize the chat container around 600px, inspect `aria-expanded`, 44px controls, and run Lighthouse Accessibility. Record the actual score (do not fabricate).

The runtime uses the Firebase Admin SDK to verify tokens including revocation. The backend stores messages in MongoDB, watches only inserts in the two allowed rooms, and publishes channel events through Pusher. Both rooms are available only after verified Google sign-in. The chat is not enabled without configuration; no auth bypass is offered. Read the contract and deployment checklist in `docs/HOMEWORK_3_CONTRACT.md`.

### Deployment (prepared, not live)

After resolving outstanding security audit findings, configure a Render Blueprint using `render.yaml` in the HW3 repository branch. Its build explicitly stops on high/critical vulnerabilities. Set secret environment variables in the Render dashboard and authorize that environment's stable egress IP in Atlas; add the final hostname to Firebase authorized domains. The backend serves the built frontend on the same HTTPS origin. Do not expose admin keys in VITE_* fields. A deployed URL has **not** been created or verified.

---

## Historical HW1 development notes (from supplied source)

# UIT S3T Lab 5 — Homework 1

React/Vite/TypeScript frontend and Express 5/TypeScript API with Mongoose 8 models. The application includes a dark landing page, an API health check, and read-only reel routes. No real esports telemetry or evidence is included.

## Prerequisites

Install Node.js 20.19+ or 22.12+ and npm. MongoDB Atlas is required for reel routes; `/api/health` works without a database URI.

## MongoDB Atlas setup (Windows PowerShell)

1. Sign in to MongoDB Atlas and create a free cluster.
2. In **Database Access**, create a database user and save its password securely. This is separate from your Atlas website login.
3. In **Network Access**, add your current public IP address. Avoid allowing access from everywhere.
4. In **Database > Connect > Drivers**, choose Node.js and copy the connection string.
5. From this project directory, create local environment files:

   ```powershell
   Copy-Item backend\.env.example backend\.env
   Copy-Item frontend\.env.example frontend\.env
   notepad backend\.env
   ```

6. In `backend/.env`, replace `<db_username>`, `<db_password>`, `<cluster-host>`, and `<database>` with the corresponding connection string values. URL-encode special characters in the database password. Keep this URI only in the ignored local `.env` file. Never paste it into source code or commit it.
7. Ensure the database user's permissions are limited to the application database.

No Atlas credentials are required for type checks, builds, or health checks. If `MONGODB_URI` is unset or the connection fails, the API reports no credential details and remains available for health checks; data routes will return a server error until MongoDB is configured.

## Install and run

```powershell
cd C:\Users\ADMIN\lab5-fullstack
npm.cmd install --cache .\.npm-cache
npm.cmd run dev
```

Frontend: <http://localhost:5173>. API: <http://localhost:4000>. Health: <http://localhost:4000/api/health>.

## Verify

```powershell
npm.cmd run typecheck
npm.cmd test --workspace backend
npm.cmd run build
npm.cmd audit --cache .\.npm-cache
```

Optional synthetic development fixtures only: with `NODE_ENV=development` and a configured `backend/.env`, run `npm.cmd run seed --workspace backend`. Fixtures are explicitly labeled synthetic and contain no esports evidence.

## Current API contract (provisional)

- `GET /api/v2/reels?limit=20&page=1` returns `{ items, page, limit, total }`.
- `GET /api/v2/reels/:id` returns `{ item }`, 400 for malformed IDs, 404 for missing reels.

The read and endorsement response shapes are provisional until the teacher's code contract is available. WebMCP and real-time chat are out of scope.

## Reel feed and endorsement

The frontend displays a vertical scroll-snap feed, source/verification labels, telemetry HUD, and player/stage filters. Offline synthetic preview is development-only and its endorsements remain disabled. Database-backed synthetic fixtures use the existing local video demos. No genuine video or verified esports source data has been supplied.

Read endpoints are `GET /api/v2/reels?limit=20&page=1` and `GET /api/v2/reels/:id`. The provisional endorsement endpoint is `PATCH /api/v2/reels/:id/endorse` with JSON `{ "voterHash": "<64 hex characters>" }`. It creates a unique signature and increments the reel count inside a MongoDB transaction. MongoDB Atlas must support transactions (replica set). The client-generated browser hash is mutable and is not authenticated identity; do not interpret it as verified unique-human support. All API details remain provisional until the teacher supplies the Slide 30 code contract.

Use a replica-set test database to run opt-in integration checks:

```powershell
$env:MONGODB_TEST_URI = "<test database URI>"
npm.cmd test --workspace backend
Remove-Item Env:MONGODB_TEST_URI
```

Sanitized connection diagnostics (run from project root; reads existing `backend/.env` via workspace cwd):

```powershell
npm.cmd run diagnose-db --workspace backend
```

The diagnostic prints a category and error code only, never connection credentials or raw error messages.

### Repair an Atlas password locally

If the sanitized diagnostic reports `authentication-rejected` (including Atlas code 8000 with an authentication message), reset the database user password in Atlas under **Security > Database Access > Edit user > Edit Password**. Do not change the IP access list. Then run this command from the project root; PowerShell prompts without echoing the password, URL-encodes it, sets `authSource=admin`, and changes only the `MONGODB_URI` line in `backend/.env`:

```powershell
.\scripts\setup-atlas-password.ps1
```

Verify using the sanitized diagnostic:

```powershell
npm.cmd run diagnose-db --workspace backend
```

The diagnostic distinguishes credential rejection from other Atlas code 8000 errors based on server error details, but displays only the category and code. If the result remains `atlas-server-rejected-auth-or-options`, verify the Atlas database username, cluster URI copied from **Database > Connect > Drivers**, supported connection options, and database user's role. Keep the network allowlist restricted to the current IP.

### Secure local setup helper

Run from the project root:

```powershell
.\scripts\setup-atlas-password.ps1
npm.cmd run diagnose-db --workspace backend
```

The helper accepts an optional `-TargetEnvFile` parameter for automated tests. The default target is `backend/.env`. Its synthetic regression harness can be run with:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File scripts/test-atlas-password-setup.ps1
```

## Homework 1 completion status and demo walkthrough

### Demo walkthrough

1. Start the API and Vite app with `npm.cmd run dev`.
2. Confirm `API CONNECTED`, then use the Player and Stage selectors to filter API reels.
3. Scroll inside the feed: cards snap vertically; video sources, if supplied, attempt muted playback only while the card is at least 65% visible.
4. Read each card's telemetry and source/verification labels. Real source data has not been supplied, so only clearly labeled demo data should be used for a presentation.
5. To see offline fixtures, stop the API and use **Synthetic preview** in a development build. Fixtures are not verified and endorsement is disabled.
6. With a replica-set MongoDB test database, use the isolated integration-test command below to demonstrate atomic endorsements and duplicate handling.

### Seed and integration safety

The seed is restricted to `NODE_ENV=development`, uses insert-only upserts, and never deletes records. The integration suite requires `MONGODB_TEST_URI` to use a database name containing `test` or `testing`; it creates and removes only its uniquely identified synthetic fixture and related signatures. Do not point this variable at the application database.

```powershell
$env:NODE_ENV = 'development'
npm.cmd run seed --workspace backend
$env:MONGODB_TEST_URI = 'mongodb+srv://<test-user>:<encoded-test-password>@<cluster>/<lab5_test>?retryWrites=true&w=majority&authSource=admin'
npm.cmd test --workspace backend
Remove-Item Env:MONGODB_TEST_URI
```

The successful Atlas diagnostic `category=uri-structure code=valid authSource=admin` and `category=connected code=0` is user-provided local verification. It is not an integration-test result from this workspace.

### Current submission blockers

- Teacher's Part 2 Slide 30 API contract is not available; endpoint shapes and browser hash identity are provisional.
- Verified esports evidence and source media were not provided. Synthetic fixtures are not evidence.
- No FFmpeg/ffprobe was installed, so no 60fps media was generated or verified.
- Browser binaries are present, but automated browser-driving tooling is not installed; playback, snap behavior, keyboard flow, responsive breakpoints, and WCAG 2.2 AA have not had an end-to-end/manual audit.
- MongoDB integration tests are prepared but were skipped here because a separate `MONGODB_TEST_URI` was not supplied.
- `npm audit` reports two critical MongoDB driver findings under the required Mongoose 8 line. No force or major upgrade was applied; do not publicly deploy until resolved.

### Actual verification in this run

- `npm.cmd install --cache .\\.npm-cache`: up to date; audit reports 2 critical vulnerabilities.
- TypeScript: passed for both workspaces.
- Unit/mock tests: backend 12 passed; 3 integration tests skipped; frontend 1 passed.
- Production builds: backend and frontend passed.
- Git ignore: `git check-ignore backend/.env .npm-cache` returned both paths.

## Synthetic video generation and database update

A local generator/validator is prepared at `scripts/generate-synthetic-videos.ps1`. Run it in Windows PowerShell after FFmpeg and FFprobe are accessible; it creates three 10-second, 720x1280, H.264 MP4 files at 60 fps in `frontend/public/videos/`, with animated test patterns, a moving box, a visible `SYNTHETIC DEMO` watermark and frame counter. It validates codec, dimensions, average frame rate and duration using FFprobe and stops on mismatch.

```powershell
cd C:\Users\ADMIN\lab5-fullstack
.\scripts\generate-synthetic-videos.ps1
```

After it reports all three verified outputs, update only the matching synthetic seed fixtures and start the app:

```powershell
$env:NODE_ENV = 'development'
npm.cmd run seed --workspace backend
npm.cmd run dev
```

The seed checks every video file exists before connecting to MongoDB. It matches only exact synthetic fixture title/source pairs, updates only `videoUrl` for existing records, preserves IDs and endorsement counts, inserts missing demo records, and deletes nothing. No actual videos were generated in the current agent environment because the Winget install path is inaccessible to this sandbox; `frontend/public/videos/` remains empty. FFprobe results are therefore pending local execution.

### Corrected FFmpeg script

The video generator now has one quoted `SYNTHETIC DEMO` drawtext watermark instead of multiple drawtext expressions, passes `-vf` as one explicit argv item, and writes to a temporary partial MP4. It publishes each target file only after FFprobe validates H.264, yuv420p, 720x1280, 60/1 fps, 600 frames, and ~10-second duration. On failure it removes the partial file and leaves any prior verified video intact.

Run locally (where Winget-installed executables are accessible):

```powershell
cd C:\Users\ADMIN\lab5-fullstack
.\scripts\generate-synthetic-videos.ps1
$env:NODE_ENV = 'development'
npm.cmd run seed --workspace backend
npm.cmd run dev
```

The current sandbox could parse but not execute the script because access to the Winget install directory was denied. No files were generated in this run; local generation and FFprobe output remain required before seed update.

### Robust watermark overlay generation

The generator now creates a per-clip watermark PNG with Windows `System.Drawing`, then overlays that looping PNG onto `testsrc2`. The FFmpeg filter uses only the image overlay graph; it contains no drawtext filter. The script validates each partial MP4 with FFprobe before moving it over the final filename, and cleans partials on error. A previous valid final is left alone if generation fails.

Run locally using the already installed FFmpeg/FFprobe:

```powershell
cd C:\Users\ADMIN\lab5-fullstack
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\generate-synthetic-videos.ps1
$env:NODE_ENV = 'development'
npm.cmd run seed --workspace backend
npm.cmd run dev
```

The current sandbox can parse the script but cannot access the Winget executable directory, so generated file and FFprobe results remain pending local execution.

## Latest media / database verification correction

Three nonempty MP4 files are now present and Vite returned HTTP 200 with `video/mp4` for all three seed URLs. Their `ftyp` signatures and byte lengths were observed. FFprobe could not be executed inside the sandbox, so codec, actual FPS, duration, and resolution remain unverified here. The generator validates these properties locally and skips a final video if FFprobe says it is already valid.

The compiled seed passed its missing/empty-file preflight and started connecting, but hung without a sanitized result and was interrupted. Do not infer that seeding succeeded. Its safe exact-match update behavior preserves existing IDs and endorsement counts. User's earlier successful Atlas ping is separately recorded as user-provided evidence.

## Latest Homework 1 local verification (2026-12-18)

Use the one-command verifier from this project directory:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\finish-homework-1.ps1
```

It reuses only an already healthy service on ports 4000/5173, reports listener PID/process name, never stops an unexpected process, and keeps its transient helper files and startup logs under the ignored `.local-verification/` directory. The frontend is started with the workspace Vite CLI using `preview --configLoader runner` from `frontend/`; there is no `preview` npm script. A distinct `lab5_integration_test_*` URI is derived in memory from the effective `MONGODB_URI`; it is never printed or persisted. Integration tests require a replica-set/transaction and write-access preflight against that distinct database.

The prior user-run acceptance report recorded PASS 13 / FAIL 6 / SKIPPED 1 / BLOCKED 1. It confirmed the three existing MP4s with FFprobe, Atlas connectivity and development seeding, unit tests, type checks, builds, API health, and a reels page. Its failed frontend and URL checks were traced to an npm `preview` script that does not exist.

The later Codex verification run recorded PASS 12 / FAIL 2 / SKIPPED 3 / BLOCKED 3. Unit tests, TypeScript, both production builds, reuse of the healthy API, health/reels endpoints, Vite preview readiness, and all three ranged video responses passed. The video responses were HTTP 206 with `video/mp4`, matching total file sizes and bytes read. FFmpeg/FFprobe were unavailable in this environment, so the valid files were not regenerated and metadata was not re-probed in that run. MongoDB URI structure passed but the network connection did not complete in the sandbox; seed and isolated integration tests were skipped. Browser playback automation is unavailable; the browser-open attempt was blocked in this session.

The audit still reports two critical package entries (`mongodb` and the `mongoose` transitive aggregate). The locked tree is `mongodb@6.20.0`, `mongoose@8.24.15` (declares `mongodb: ~6.20.0`), and `express@5.3.0`. The critical SRV advisory is patched in MongoDB driver 7.8.0, outside Mongoose 8's declared driver range; npm reports no compatible automatic fix. No forced or breaking upgrade was applied. See the sanitized local report and advisory detail in `docs/HOMEWORK_1_LOCAL_VERIFICATION.md` and `AI_FAILURE_AUDIT.md`.

The browser voter hash and endpoint response shape remain provisional pending the teacher's Slide 30 contract. No genuine raw esports evidence has been supplied; all generated media and telemetry are synthetic demos.

## Latest local video and synthetic test-vote behavior

The seeded `videoUrl` values are site-root paths such as `/videos/stage-synthetic-60fps.mp4`; the frontend resolves them against its own origin (`http://localhost:5173`), not the API host. Visible play/pause controls and an accessible playback error are shown over each video. IntersectionObserver still attempts muted autoplay for the active card and pauses off-screen cards. Three existing videos were left unchanged; the latest HTTP range check returned 206 `video/mp4` for each.

Database-backed synthetic fixtures are separate from offline preview fixtures. Offline preview remains non-persistent and endorsements stay disabled. To demonstrate local database test votes, set both server and Vite flags before starting the app:

```powershell
$env:NODE_ENV='development'
$env:ENABLE_SYNTHETIC_TEST_ENDORSEMENTS='true'
$env:VITE_ENABLE_SYNTHETIC_TEST_ENDORSEMENTS='true'
npm.cmd run dev
```

Restart the app without those flags to disable the feature. It also requires the API health feature flag, which is false outside `NODE_ENV=development`. Test votes use `synthetic_test_endorsements` with a unique `{ reelId, voterHash }` index and are never included in `AppealSignature` or `Reel.endorseCount`; the UI labels them as test-only and not community support. The endpoint is provisional pending the teacher's Slide 30 contract. Do not enable for production.
## Final verification update — 2026-12-18

Final offline run: backend 16 passed, 4 isolated MongoDB integration tests skipped; frontend 4 passed. Both workspace TypeScript checks and production builds passed. Live GET requests confirmed all three synthetic database records and their video paths; Vite served each as HTTP 206 `video/mp4` with readable ranged bytes. API health returned `ok`; the running service reports the local test-endorsement feature disabled. The existing MP4s and `backend/.env` were not modified.

An isolated database URI was derived in memory from local configuration and the integration test attempt timed out during MongoDB setup in this execution environment. The integration assertions therefore did not run; no operation was redirected to the application database. Browser playback state also remains unverified because the environment blocked the isolated Chrome launch. See `docs/HOMEWORK_1_TEST_REPORT.md` for details.
## One-command local demo

From the project root, run:

```powershell
npm.cmd run demo:hw1
```

The runner sets the local development and test-vote flags in memory, checks ports 4000 and 5173, reuses only matching services with the expected capability status, and starts missing services. It stops a stale process only when its command line matches this workspace or the port responds with the exact Lab 5 service health fingerprint. It never stops an unidentified listener. MongoDB readiness, API/reels readiness, and Vite capability agreement are reported without printing connection details. The browser opens at `http://localhost:5173`; press Ctrl+C to stop services started by the runner. A service that was already healthy remains running.

To safely exercise the runner's environment propagation and process-ownership checks without starting services, use `node scripts/demo-hw1.mjs --self-test`.
## Runtime fix verification — 2026-12-18

Run `npm.cmd run demo:hw1` from the project root. The runner sets development/test flags in memory, checks port listeners using `netstat` on Windows, safely recognizes stale Lab 5 services, compiles the backend before startup, verifies the Vite capability endpoint and API health, then opens the local page. It does not print or edit `MONGODB_URI`.

The runtime investigation found that Vite had the frontend test flag but an older API process had the feature disabled. The runner replaced that stale Lab 5 API process and started the compiled backend with the feature enabled. Fresh Vite and API health checks both reported the test feature enabled. In this Codex environment, MongoDB remained disconnected, so the UI correctly keeps test-vote controls disabled until database readiness is true. Browser launch was blocked here; playback was not re-observed.

Video lifecycle setup now restores the source after StrictMode development cleanup/remount. Playback errors distinguish autoplay policy, abort/cleanup races, unsupported media, and decode/network errors. No video was regenerated.