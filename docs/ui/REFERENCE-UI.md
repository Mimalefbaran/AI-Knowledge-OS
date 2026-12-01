# UI reference notes

**Source:** user-supplied `design/reference-ui.webp`. This is a visual reference, not an approval to bypass the S0 feature freeze.

## Visible visual language

- White canvas with very light gray separators and restrained monochrome iconography.
- Slim left navigation rail, roughly 48 px wide in the supplied 1298 × 812 image.
- Compact top chrome: sidebar control, app/workspace icon, centered search field, and a right-side panel control.
- Breadcrumb row below the top bar, with back/forward controls and a three-dot page menu.
- Narrow centered document column with large title, muted metadata controls, and a text-first body.
- Metadata is presented as small rounded property chips (the reference shows a folder-note type and a tag), with a low-emphasis “New Property” affordance.
- Body copy has a readable measure and generous whitespace; a thin horizontal divider separates content.
- Small utility controls float near the lower-right edge; the bottom safe-area indicator is visible in the reference capture.

## Implementation constraints for the later UI task

- Build a responsive web interface; do not implement Electron in the MVP.
- Preserve keyboard access, visible focus, semantic landmarks, and accessible names even where the screenshot shows icon-only controls.
- On narrow screens, collapse the left rail and keep search/title/content usable without horizontal scrolling.
- Treat the screenshot as a visual target, not as a source of product behavior or data-model semantics. Those come from the architecture report and `AGENTS.md`.
- Begin UI implementation only after S0 is closed and the relevant feature plan is accepted.
