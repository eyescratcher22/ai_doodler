# Development Log

## Current status

- Existing: webpage sketching, raster persistence, undo, PNG download, and JSON export.
- Added: experimental Gemini sketch explanation, awaiting a browser/API-key run-through.
- Added: Tailwind CSS build for the popup, settings page, and in-page toolbar.
- Removed the old popup and options CSS files; dynamic drawing coordinates and user-selected colors remain inline values.

## Technical decisions

- Send only the doodle canvas image to Gemini; do not include page text or URL.
- Resize the canvas image to at most 1600 pixels on its longest side before sending.
- Keep the Gemini request in the Manifest V3 service worker and use a user-provided key stored in local extension storage.
- Treat this key flow as personal development only; a shared release needs a backend proxy.

## Concepts covered

- Multimodal image input using base64 data.
- Extension messaging from a content script to a service worker.
- Host permissions for cross-origin API requests.
- Local extension storage for user settings.
- Tailwind CLI scans static HTML/JavaScript classes and writes bundled CSS at build time; the extension does not fetch CSS from a CDN.

## Known issue and next task

- Browser behavior and a real Gemini response have not yet been verified.
- Rebuild with `npm run build:css`, reload the extension, and review popup, settings, and toolbar styles.
- Add a personal API key in the options page, then test the sketch explanation and inspect service worker errors if it fails.
