# AI Failure Audit

## Keyboard activation in the browser check

- **Observed defect** — The AI-generated smoke test focused the theme button but timed out waiting for the theme to change.
- **Root cause** — The synthetic Enter key-down event omitted the Enter text that Edge needed to activate the button in this test.
- **Verified fix** — Sending the Enter text activated the theme button and all three section buttons. Omitting it again reproduced the timeout.

## Form input in the browser check

- **Observed defect** — The AI-generated smoke test attempted to type into Email and timed out with the field still empty.
- **Root cause** — The test relied on mouse coordinates while the validation message changed the form layout. The browser reported that focus was on the document body when the test expected the Email field to receive input.
- **Verified fix** — After checking the validation message, the test explicitly focused each input before typing. The form accepted valid data, enabled Submit, and rendered the submitted JSON.

## Exercise 0.2 browser checks

- **Mobile overflow** — The AI-generated check compared document scroll width with viewport width, which included the vertical scrollbar. Comparing scroll width with document client width verified that both were 305px in a 320px viewport.
- **Profiler setup** — The AI-generated Vite test plugin tried to wrap `ThemeToggle` after JSX transformation, so the Profiler never mounted. Running the plugin before JSX transformation verified a mount commit and zero further commits during pagination.
- **Reduced motion** — The AI-generated check searched for a literal declaration in serialized CSS and failed to verify the rendered behavior. Checking the computed animation name on a skeleton element with reduced motion emulated verified that the animation was disabled.

## Exercise 1.1 browser check

- **Tab-switch playback check** — The AI-generated Edge script attempted to return live video elements through the DevTools protocol. The protocol rejected the object reference chain before the test could switch tabs. Retaining the video references inside the page and returning only primitive assertion results fixed the check. The rerun verified that switching to Evidence or Chat paused all retained videos and disconnected the observer.

## Exercise 1.2 · Endorsement error handling

- **Observed defect** — The initial fetch wrapper replaced a network exception without retaining its cause. ESLint reported `preserve-caught-error` and failed.
- **Verified fix** — The wrapper now preserves the original exception as its cause while displaying a readable message. Lint passed, and a browser test confirmed that a rejected request displayed the error without changing the count.
- **Verification** — All 22 tests passed with an isolated MongoDB 8.0.38 instance, including concurrent writes, persistence across an API restart, and repeat seeding. Headless Edge verified the real increment, persistence after refresh, invalid ID handling, and retry after a failed load.

## Exercise 1.2 · Instructor contract correction

- **Observed mismatch** — The first implementation inferred an unversioned POST route, returned only the count and ID, and omitted the required `runValidators` update option.
- **Verified fix** — HTTP tests checked `PATCH /api/v2/reels/:id/endorse`, the exact update options, the full updated Reel, and rejection of the old route and method. All 23 tests passed, including concurrent writes against MongoDB. Edge confirmed the PATCH request and the saved count after refresh while running the temporary demo.

## Exercise 2.1 · Dependency and verification audit

- **Observed dependency issues** — The first audit after installing Firebase reported a vulnerable gRPC dependency pulled in by Firestore. It also flagged the existing ESLint dependencies `cross-spawn` and `minimatch`.
- **Verified fix** — The resolved versions are now `@grpc/grpc-js@1.13.7`, `cross-spawn@7.1.2`, and `minimatch@11.0.10`. A fresh audit reported zero vulnerabilities. Chat uses Firebase App and Auth.
- **Verification** — All 33 automated tests passed, including seven tests with mocked Pusher and Firebase SDKs. A separate Edge run verified the local Chat workflow, prior Dashboard features, real MongoDB endorsements, and inherited Lab 4 routes. Both external providers were unconfigured for that browser run, and it recorded no provider traffic.

## Exercise 2.2 · Browser reload verification

- **Observed defect** — The temporary Edge script checked for a Dashboard button immediately after requesting reload. It could match the old document and then fail when the button disappeared during navigation.
- **Verified fix** — The script now waits for a new navigation time origin and the new Dashboard button. The rerun verified saved history after reload, room isolation, duplicate event suppression, and sign-out using controlled provider mocks with real MongoDB. A separate run verified the credential-free demo.

## Exercise 3.1 · WebMCP compatibility verification

- **Observed API difference** — The current WebMCP draft uses `document.modelContext`, `inputSchema`, nested read-only annotations, and registration-signal cleanup. The instructor example uses the earlier Navigator and name-based cleanup form.
- **Verification** — Eight new mock-based tests passed alongside the 42 baseline tests. The installed Chrome 158 with the WebMCP testing flag verified native registration, execution, the read-only annotation, and cleanup. Default Edge 158 exposed neither API and passed the Dashboard regression checks. No AI-generated implementation defect was observed in these checks.

## Exercise 3.2 · Consent and styling verification

- **Stylesheet import placement** — The initial AI-generated patch placed the Tailwind imports after existing style rules. Moving the imports to the start of the stylesheet let the build process them. The Edge rerun verified the utility spacing and CSS Module layout on the composer.
- **Browser assertion** — The first Edge test expected the computed display to be `inline-flex`. The browser reports `flex` because the send button is a grid item. The rerun checked the actual flex layout and utility gap and passed.
- **Verification** — All 60 automated tests passed. Controlled mocks covered successful confirmation and the blocked cases. Native Chrome registered the tool, reported `confirmation_unavailable`, and issued no Chat POST. The running demo served `/llms.txt` as plain text. Live Firebase and Pusher were not used.
