
# Lab 5 · React

React + Vite + React Router v7

## Exercise 0.1 · Pure useReducer and Split Context

Open `/dashboard` to view **#JusticeForHimassTanVuu**. The dashboard starts in dark mode with Reels selected. Use the theme button to switch between dark and light, and use Evidence, Reels, or Chat to change the active section.

- `appReducer` returns new state for `TOGGLE_THEME` and `SET_ACTIVE_TAB` and returns the original state for unknown actions. `SET_ACTIVE_TAB` takes the section ID in `action.payload`.
- `AppProvider` uses `useReducer` and exposes state and dispatch through `AppStateContext` and `AppDispatchContext`. Consumers use `useAppState` and `useAppDispatch`.
- A theme-dependent effect sets `document.documentElement.dataset.theme`. `ThemeToggle` consumes only dispatch, and the CSS keyed to that attribute shows the appropriate button label.
- App state contains `theme` and `activeTab`. Pagination belongs in the component that owns the paginated content.

Run the reducer tests, lint, and production build with `npm test`, `npm run lint`, and `npm run build`.

## Exercise 0.2 · Zero-Effect Pagination and Container Queries

Run `npm run dev`, open `/dashboard`, and select **Evidence**. The section has 19 synthetic demo records with six per page. **Previous** is disabled on page 1, and **Next** is disabled on page 4, which shows the final record. Use Tab to reach the pagination buttons and Enter or Space to activate them. A polite live region announces the page number.

`EvidenceSection` owns the requested page. The page bounds and the visible slice are calculated during render. If the data shrinks, the displayed page clamps to the new last page. An empty dataset shows a message and page 1 of 1 with both controls disabled. Opening Evidence again starts at page 1.

Resize the viewport or the Evidence container to check its layout. The grid shows one column below 32rem of container width, two from 32rem, and three from 48rem. Toggle the theme and check that the cards and pagination remain readable.

### Verify render isolation in React DevTools

1. Open the development app, select **Evidence**, and start a recording in the React DevTools **Profiler** tab.
2. Click **Next**, then **Previous**. Stop recording.
3. Select the pagination commits in the flamegraph. `EvidenceSection` and its descendants render. `ThemeToggle` should appear greyed out if visible in the tree.

Run `npm test` for the pagination and reducer tests.

## Exercise 1.1 · Vertical Reels and IntersectionObserver

Run `npm run dev` and open `/dashboard` → **Reels**. Scroll or swipe in the feed. With the feed focused, use Up, Down, Page Up, or Page Down. Each reel snaps to the top of the feed. A shared observer starts muted playback at 75% visibility and pauses the outgoing reel. Leaving Reels disconnects the observer and pauses its videos.

The three portrait WebM files in `public/reels/` are original, silent, geometric animations generated with Canvas and encoded as VP8. Vite serves them locally. They are synthetic playback fixtures. Exercise 1.2 adds the persistent **Endorse** count.

Use Tab to reach the Play or Pause and Endorse buttons, then press Enter or Space. Enable reduced motion in your browser or operating system to disable the caption marquee. To check autoplay and cleanup, scroll rapidly to the last reel, scroll back, and switch to Evidence or Chat while a reel is playing. Run `npm test` for visibility threshold, race, and cleanup coverage.

## Lab 5 Exercise 1.2 · Express, Mongoose, and MongoDB

Each `Reel` has a MongoDB ObjectId, a unique slug matching a demo fixture, a title, description, video filename, and an endorsement count that defaults to zero.

### Start the temporary demo in PowerShell

```powershell
npm ci
npm run demo
```

Open the dashboard URL printed by the command. It starts an isolated MongoDB process, seeds three demo reels, and starts both Express and Vite. It uses a temporary database even if `MONGODB_URI` is configured. Counts survive page refreshes during that run and reset the next time you start the demo. Press Ctrl+C to stop it.

The first run downloads and caches the MongoDB binary. On Windows x64 the download is about 772 MiB. Future runs reuse the cached binary. If you already have a compatible MongoDB 8.0.38 executable, you can point the demo at it:

```powershell
$env:MONGOMS_SYSTEM_BINARY = 'C:\path\to\mongod.exe'
npm run demo
```

### Use a persistent MongoDB database

Set `MONGODB_URI` in your environment or an ignored `.env` file. Use a URI with a database name and read/write access. `.env.example` shows the configuration format.

```powershell
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
notepad .env
npm run seed
npm run server
```

Run `npm run dev` in a second terminal. Vite proxies `/api` to the loopback backend at port `3001` by default. If you change `API_PORT` in `.env`, restart both processes. Repeat seeding preserves endorsement counts. To verify the production build locally, run `npm run build` and then `npm run preview` with the backend running.

### API

| Method and path | Result |
| --- | --- |
| `GET /api/reels` | Returns the seeded reel records and current counts |
| `PATCH /api/v2/reels/:id/endorse` | Atomically increments the count by one and returns the full updated reel |

Use the `_id` from the list. The PATCH requires no request body. An invalid ObjectId returns `400`, an unknown ObjectId returns `404`, and a database failure returns `503`.

```powershell
$reel = (Invoke-RestMethod 'http://127.0.0.1:3001/api/reels')[0]
Invoke-RestMethod -Method Patch "http://127.0.0.1:3001/api/v2/reels/$($reel._id)/endorse"
```

### Verify persistence

Open **Reels**, wait for a count to load, click **Endorse**, and confirm the count increases by one. Refresh and check that the updated count loads again. In persistent mode, you can also stop just the backend, reload, and check that the count is unavailable while video playback continues. Restart the backend and select **Retry endorsements**.

`npm test` runs all tests, including the temporary MongoDB integration test. `npm run test:db` runs that test alone. To run it against a different MongoDB instance, set `MONGODB_TEST_URI` in the shell or in `.env` for `npm run test:db`. Use credentials allowed to create and drop the randomly named test database. The test checks concurrent increments, persistence across an API restart, and reseeding.

## Lab 5 Exercise 2.1 · Pusher Channels and Firebase Auth

Run `npm ci` and `npm run demo`, then open **Chat** on the printed dashboard URL. Missing live settings enable a labeled local demo with sample messages. Select a room and add a local message to preview the composer. Demo messages live only in the mounted Chat tab. Firebase sign-in is unavailable until a Firebase web app is configured. Exercise 2.2 connects the live composer to the authenticated API.

### Configure the external services

Copy `.env.example` to `.env` if you do not already have one. Fill in the public client values for the services you want to test and restart Vite or `npm run demo`.

| Variable | Value |
| --- | --- |
| `VITE_PUSHER_KEY`, `VITE_PUSHER_CLUSTER` | Pusher Channels app key and cluster |
| `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN` | `apiKey` and `authDomain` from your Firebase web app |
| `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_APP_ID` | `projectId` and `appId` from the same Firebase web app |

Real `.env` files are Git-ignored. Vite exposes `VITE_` values to the browser. Keep Pusher server secrets and Firebase Admin credentials out of those variables and out of the repository.

1. In Firebase Authentication, enable **Google** as a sign-in provider and authorize the hostname you use to open the app, such as `localhost` for your development project. Open Chat and verify Google sign-in, the signed-in status, and sign-out. [Firebase web authentication guide](https://firebase.google.com/docs/auth/web/google-signin) and [authorized-domain notes](https://firebase.google.com/docs/auth/faq-and-troubleshooting).
2. With live settings configured, sign in and select **General** in Chat. Use the Pusher dashboard or a trusted test publisher to send an event named `chat-message` to `room-general`. Use a unique message ID for each event. Switch to Reels or Evidence within Chat to verify subscription changes. These Pusher channels are public demo channels. Send synthetic test data only. [Pusher Channels JavaScript guide](https://pusher.com/docs/channels/getting_started/javascript/).

```json
{ "_id": "000000000000000000000001", "senderName": "Demo publisher", "text": "Hello from Pusher", "createdAt": "2026-12-07T12:00:00.000Z" }
```

The Chat subscription effect depends only on the room ID. React's `useEffectEvent` delivers messages to the latest callback without reopening the connection on typing, message updates, or theme changes. Leaving the room or Chat unbinds the channel, unsubscribes, and disconnects.

`npm run test:chat` runs the React lifecycle tests with mocked Pusher and Firebase SDKs. `npm test` also checks message IDs and the existing exercises. Headless Edge verified local Chat against the temporary MongoDB demo with both providers unconfigured. Live Pusher and Firebase verification requires your service configuration.

## Lab 5 Exercise 2.2 · Change Streams and token-verified Chat

### Local demo

```powershell
npm ci
npm run demo
```

Open **Dashboard → Chat** on the printed URL. The demo now starts a one-member MongoDB replica set using the same cached MongoDB 8.0.38 binary. It needs no separate MongoDB service and data resets when the demo restarts. If the client or server live settings are missing, the composer works locally and sends no message requests. Locally added messages stay in that Chat mount.

### Live setup

1. Configure the Firebase web app and Pusher client settings from Exercise 2.1. Use the same Firebase project and Pusher app on the server and client.
2. In the Git-ignored `.env`, set `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, and `FIREBASE_PRIVATE_KEY` from the Firebase Admin service account. A quoted PEM value can use literal `\n` sequences between lines. Set `PUSHER_APP_ID`, `PUSHER_KEY`, `PUSHER_SECRET`, and `PUSHER_CLUSTER` from the Pusher Channels app. Keep these server values out of all `VITE_` variables. Live verification rejects Firebase Auth emulator configuration. [Firebase Admin token verification](https://firebase.google.com/docs/auth/admin/verify-id-tokens).
3. Restart `npm run demo` to test live services with the temporary database. For durable data, use `MONGODB_URI` with a replica set or sharded cluster, then follow the existing `npm run seed`, `npm run server`, and `npm run dev` workflow. Use HTTPS for live deployment. [MongoDB Change Streams requirements](https://www.mongodb.com/docs/manual/changestreams/).

| Method and path | Result |
| --- | --- |
| `GET /api/v2/chat/status` | Reports whether server-side Chat is configured |
| `GET /api/v2/rooms/:roomId/messages` | Loads up to 50 recent messages in the requested room |
| `POST /api/v2/rooms/:roomId/messages` | Saves a JSON body containing `text` and returns the inserted message |

Both message routes require `Authorization: Bearer <Firebase ID token>`. The allowed rooms are `general`, `reels`, and `evidence`. Text is trimmed and limited to 500 characters. The server verifies tokens and revocation through Firebase Admin and derives the sender from verified claims. The role defaults to `member` unless a trusted custom claim sets `role: "admin"`. The API returns `401` for missing or invalid tokens and `404` for unknown rooms.

The watcher broadcasts inserts only. It sends `chat-message` to `room-${roomId}` with `_id`, `text`, `senderName`, and `createdAt`. These are public Pusher channels. Keep test messages synthetic and non-sensitive. The client merges API and event results by MongoDB ID and refreshes room history after a subscription succeeds.

The watcher retains its resume token in memory while the process runs. Run one watcher-enabled API process for a given deployment. A process restart or expired oplog can interrupt event delivery. Saved messages remain available through room history.

### Verify

For a live check, open two browser sessions with valid Google sign-in. Select the same room in each, send a synthetic message, and check that each session displays it once. Switch one session to another room and send again. The other room should receive nothing. Refresh the original room to check history. In a signed-out session, verify that the composer requires sign-in.

`npm test` includes controlled Firebase/Pusher mocks and a real temporary replica-set test for insert events, room isolation, retry, and cleanup. `npm run test:db` runs the MongoDB integration suites. The Chat suite always uses its own temporary replica set.

Headless Edge verified the credential-free demo separately from the authenticated browser flow. The authenticated check used mocked Firebase/Pusher services and real Express and MongoDB. Live external-service delivery and token verification require the configuration above.

## Lab 5 Exercise 3.1 · Browser WebMCP Evidence search

Run `npm run demo`, open the printed Dashboard URL, and select **Evidence**. That tab owns the `searchEvidenceClips` tool. It searches all existing synthetic Evidence fixtures by exact player alias, ignoring case and surrounding whitespace. The response is `{ synthetic: true, clips: [...] }`, with only the existing IDs, player aliases, titles, and descriptions. The tool is read-only and leaves the registry when you leave Evidence.

### WebMCP API compatibility

| Instructor example | Browser implementation |
| --- | --- |
| `navigator.modelContext.registerTool(tool)` | Uses `document.modelContext` when available and falls back to `navigator.modelContext`. |
| `parameters` | Declares the required string `player` using the tool's JSON Schema in `inputSchema`. |
| `readOnlyHint: true` | Sets `annotations.readOnlyHint: true`. |
| `unregisterTool(name)` | Calls the legacy method where present. The current registration receives an `AbortSignal` that React aborts during cleanup. |

These spellings follow the current WebMCP Community Group draft. Evidence browsing and pagination work when neither API is available. The extension-free app uses no polyfill. [WebMCP draft](https://webmachinelearning.github.io/webmcp/), [Chrome WebMCP API changes](https://developer.chrome.com/docs/ai/webmcp/updates).

### Verify the tool

- `npm test` includes mocked Navigator and Document APIs. The tests cover filtering, read-only output, re-rendering, StrictMode, and cleanup.
- For a native check in an installed compatible Chromium browser, use its optional **WebMCP for testing** flag if the API is disabled by default. Open **Evidence**, then use the console without installing an extension. [Chrome WebMCP setup](https://developer.chrome.com/docs/ai/webmcp).

  ```js
  const context = document.modelContext;
  const tool = (await context.getTools()).find(({ name }) => name === "searchEvidenceClips");
  const result = await context.executeTool(tool, { player: "Demo Player A" });
  typeof result === "string" ? JSON.parse(result) : result;
  ```

  The response contains five synthetic clips. Switch to Reels or Chat and run `await context.getTools()` again to check that the Evidence tool was removed.

## Lab 5 Exercise 3.2 · Human confirmation and agent discovery

Run `npm run demo` and open the printed Dashboard URL. The app serves the tool descriptions, schemas, API routes, and agent policies at `/llms.txt`. There is no application-level rate limiter. The existing API limits on message length and history size still apply.

`searchEvidenceClips` remains read-only on the **Evidence** tab. On **Chat**, `sendSupportMessage` accepts `{ "roomId": "general", "message": "Example support message" }`. The allowed rooms are `general`, `reels`, and `evidence`. With live Chat and a signed-in Firebase user, the tool uses the invocation's `requestUserInteraction` callback to show the exact room ID and the message it will send. It trims surrounding whitespace once, before showing the confirmation. Approval is required before obtaining an ID token or calling the existing authenticated POST route. Cancellation or rejection prevents submission. Agents should stop if approval is unavailable.

The earlier WebMCP proposal included `requestUserInteraction` on the execution client. The current draft supplies an execution signal and has no such method. The tool can register through either API and reports `confirmation_unavailable` on invocations that lack the method. The consequential annotation is metadata. Manual Chat and the credential-free demo remain available. [Earlier proposal](https://webmachinelearning.github.io/webmcp/docs/proposal.html#agent), [current draft](https://webmachinelearning.github.io/webmcp/#tool-execute-callback-options-dictionary).

The Chat composer uses a CSS Module for layout, prefixed Tailwind utilities for the send button, and a Lucide icon beside the text label. Tailwind's global reset is excluded. The project retains React 19. The starting code contained neither styled-components nor phosphor-react.

### Verify

1. Visit the demo's `/llms.txt` URL and confirm both tool names and their security policies appear.
2. In a browser with the native WebMCP preview enabled, open **Evidence** and verify `searchEvidenceClips` still works. Switch to **Chat** and discover `sendSupportMessage`. With the current Document API, invoking it reports `confirmation_unavailable` and sends no Chat POST. Leaving Chat unregisters it.
3. Run `npm run test:chat` to verify approval, rejection, cancelled execution, and missing consent or authentication with controlled mocks. Live Firebase and Pusher verification requires the credentials documented in Exercise 2.2.

## Lab 4 exercises

### Exercise 1.1 - Performance & Resiliency
- React.lazy()
- Suspense
- Skeleton Loading
- Route-level Code Splitting

[View Exercise 1.1](src/exercises/exercise-1.1/README.md)

### Exercise 1.2 - React Router v7
- Routes and Route
- Declarative Routing
- Element Prop Syntax

[View Exercise 1.2](src/exercises/exercise-1.2/README.md)

### Exercise 1.2.1 - Layout Architecture
- Nested Routes
- Outlet
- NavLink
- Active Link Styling

[View Exercise 1.2.1](src/exercises/exercise-1.2.1/README.md)

### Exercise 1.2.2 - Master-Detail View
- CSS Grid
- useParams()
- Dynamic Person Details
- 404 Handling

[View Exercise 1.2.2](src/exercises/exercise-1.2.2/README.md)

### Exercise 1.3 - Validation Anti-Patterns
- InputField
- SimpleForm
- Controlled Components
- Derived State Validation
- Avoiding useEffect Chains

[View Exercise 1.3](src/exercises/exercise-1.3/README.md)

## Project Structure

- src/components - Shared React components
- src/pages - Application pages
- src/data - Sample data
- src/exercises - Documentation for each exercise
- src/App.jsx - React Router configuration
- src/App.css - Application styling

## Installation

Install dependencies:

    npm install

Start the development server:

    npm run dev

Build for production:

    npm run build

## Demo Routes

| Exercise | Route |
|---|---|
| 0.1 | /dashboard |
| 0.2 | /dashboard → Evidence |
| Lab 5 1.1 | /dashboard → Reels |
| Lab 5 1.2 | /dashboard → Reels → Endorse |
| Lab 5 2.1 | /dashboard → Chat |
| Lab 5 2.2 | /dashboard → Chat → Send message |
| Lab 5 3.1 | /dashboard → Evidence → WebMCP |
| Lab 5 3.2 | /dashboard → Chat → WebMCP, /llms.txt |
| Lab 4 1.1 | /people/1 |
| 1.2 | / |
| 1.2.1 | /people |
| 1.2.2 | /people/1 |
| 1.3 | /form |

## Technologies

- React
- Vite
- React Router v7
- JavaScript JSX
- CSS Grid
