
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
