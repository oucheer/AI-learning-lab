# Model Full-Screen Fix — v2.4.9

## Cause found in v2.4.8
The upstream Transformer Explainer sets `minScreenWidth = 1300px` and its `#landing` keeps this minimum width. v2.4.8 embedded the upstream UI in an iframe whose width was limited to the portal's content column (viewport width minus the 246px sidebar). The outer `.model-viewer-shell` also used `overflow:hidden`, which could clip the right-hand controls and diagrams.

A second integration problem was the upstream return button: while embedded, `window.location.assign('/')` navigated inside the iframe rather than leaving the frame.

## Fix
- The Model sidebar entry and homepage callout now navigate to `/transformer-explainer/` as a top-level page.
- Removed the iframe and replaced `#page-model` with a clear launch/fallback card.
- The upstream page now receives the full browser viewport and its existing 1300px layout is no longer clipped by a parent panel.
- The upstream topbar return button navigates back to the portal root because the Model app is top-level.
- No changes were made to the restored native Transformer teaching page or its baseline files.

## Offline interaction boundary
The included upstream build uses five bundled precomputed examples. Example selection, temperature, Top-K / Top-P sampling, attention and layer visualizations remain interactive. Arbitrary prompt inference is not active because GPT-2 ONNX weight shards and tokenizer runtime assets are not included in this offline distribution. This is an explicit offline limitation, not a broken Generate button; the UI explains this state.

## Verification
- Python unit tests: 35/35 passed.
- `scripts/doctor.py`: passed.
- Windows launcher static tests: 5/5 passed.
- `node --check app.js`: passed.
- Upstream static build verifier: 85 compiled files, 119 local references checked, 0 missing.
- Local HTTP smoke test: 8/8 portal/model/JS/CSS/image/WASM endpoints returned HTTP 200.
- Browser E2E: not completed; Chromium in this execution environment was blocked by administrator policy. Target-Windows visual and click acceptance remains outstanding.
