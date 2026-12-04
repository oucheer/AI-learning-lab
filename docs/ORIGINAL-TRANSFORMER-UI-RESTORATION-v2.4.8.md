# Original Transformer UI Restoration — v2.4.8

## Recovery baseline
The original portal interface was recovered from the archived `AI-Learning-Lab-v2.4.4-transformer-explainer-offline.zip` project. Its `index.html`, `app.js`, `styles.css`, and `transformer-explainer-offline.html` were restored as the baseline.

## Restored original Transformer teaching UI
The original visible `#page-transformer` teaching experience is the TXE teaching visualizer. The original lower Transformer workbench markup and calculation code are also retained from the archive (including their original baseline CSS visibility state). The TXE section includes `#txePrompt`, sample buttons, `#txeRun`, token strip, four interactive stages (`embedding`, `attention`, `mlp`, `output`), detail cards, attention map, Temperature control, probability rows, and concept links. The original `renderTxe()` / `initTxe()` functions and `.txe-*` CSS are restored.

The lower workbench source remains in the original page and codebase, including outer-stage navigation, `buildTransformerMath()`, Q/K/V and Attention calculations, Transformer Block, Logits, Top-K, Temperature and autoregressive Token generation. Its CSS visibility is kept as it was in the recovered v2.4.4 baseline; this restoration does not silently redesign that historical page.

## Additional upstream Model page
The successful upstream static build supplied by the user is kept at `/transformer-explainer/` and opened on its own full-page route `/transformer-explainer/` from a separate navigation item (updated in v2.4.9 to avoid iframe clipping). The original teaching page is not replaced by this page.

## Regression contract
- `#page-transformer` must contain `.txe-lab` AND `.transformer-workbench`.
- `app.js` must define and initialize `renderTxe()` / `initTxe()`.
- `styles.css` must retain `.txe-*` rules.
- `transformer-explainer-offline.html` must remain present.
- `#page-model` and `/transformer-explainer/` are additive only.
