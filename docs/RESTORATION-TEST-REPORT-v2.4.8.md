# Restoration Report — v2.4.8

## Restored baseline
- Source archive: `AI-Learning-Lab-v2.4.4-transformer-explainer-offline.zip` (found in the prior project Library).
- Restored exact original `index.html`, `app.js`, `styles.css`, and `transformer-explainer-offline.html` before additive changes.
- Added only the independent `Transformer Model` navigation item, homepage callout, and `#page-model` content from the previous build.

## Required preserved original UI elements
- `.txe-lab`, `#txePrompt`, `#txeRun`, three sample prompts, token strip, four stages, detail content, attention map, Temperature and probability list.
- `renderTxe()`, `renderTxeDetail()`, `initTxe()` and initial `initTxe()` call.
- `.txe-*` responsive styles and original offline explanatory page.
- The lower workbench source, matrix panels, Transformer Block, logits and decoding logic are also retained from the v2.4.4 source baseline; the restore keeps that baseline’s original CSS visibility behavior.

## Verification
- Python unit tests: 35/35 passed.
- `node --check app.js`: passed.
- `scripts/doctor.py`: passed; reports the restored Transformer teaching UI and the separate Model page.
- Windows launcher static tests: 5/5 passed.
- Static upstream verifier: 85 files; 119 local references checked, 0 missing.
- HTTP smoke check: portal root, JS, CSS, original offline page, upstream page, version JSON and ONNX WASM all returned HTTP 200; WASM content type was `application/wasm`.
- The original page, TXE behavior, baseline CSS prefix and offline explainer file match recorded v2.4.4 SHA256 fingerprints.

> Update after v2.4.9: the orphaned `_app/immutable/assets/ort-wasm-simd-threaded.jsep.*.wasm` (22.6 MB) was deleted. The route is now 84 files / 11 MB. The offline edition never instantiates that binary — no `fetch`, no `import`, no `preload` link — verified by a headless-browser run that completed all 26 requests with HTTP 200 and zero 404s. `verify_transformer_static_build.py` now fails if any unreferenced `.wasm` file is present, so the redundancy cannot silently return.

Static and unit tests do not replace a user's browser E2E acceptance. This environment cannot complete the final Windows Chromium visual/click acceptance.
