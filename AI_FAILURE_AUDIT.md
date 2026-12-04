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
