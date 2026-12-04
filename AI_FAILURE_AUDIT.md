# AI Failure Audit

## Keyboard activation in the browser check

- **Observed defect** — The AI-generated smoke test focused the theme button but timed out waiting for the theme to change.
- **Root cause** — The synthetic Enter key-down event omitted the Enter text that Edge needed to activate the button in this test.
- **Verified fix** — Sending the Enter text activated the theme button and all three section buttons. Omitting it again reproduced the timeout.

## Form input in the browser check

- **Observed defect** — The AI-generated smoke test attempted to type into Email and timed out with the field still empty.
- **Root cause** — The test relied on mouse coordinates while the validation message changed the form layout. The browser reported that focus was on the document body when the test expected the Email field to receive input.
- **Verified fix** — After checking the validation message, the test explicitly focused each input before typing. The form accepted valid data, enabled Submit, and rendered the submitted JSON.
