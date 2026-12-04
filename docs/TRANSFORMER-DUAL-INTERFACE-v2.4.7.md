# Transformer dual-interface change — v2.4.7 (superseded)

> **Correction in v2.4.8:** The v2.4.7 package did not preserve the original visible Transformer teaching UI. It removed the `txe-lab` section, `renderTxe()` / `initTxe()` and `.txe-*` styles. Keeping some lower-level workbench code was not equivalent to preserving the complete original page. This historical file is superseded by `ORIGINAL-TRANSFORMER-UI-RESTORATION-v2.4.8.md`.

The intended product rule remains: the user's existing Transformer teaching interface must remain unchanged; the compiled upstream `poloclub/transformer-explainer` interface is an additional Model page.

- `#transformer` is the original teaching page recovered from the v2.4.4 archive.
- `Transformer Model` navigates directly to `/transformer-explainer/` as a top-level page (v2.4.9; no iframe).
- Six original experiment cards and the six-item completion counter remain unchanged.

See the v2.4.8 restoration report for the correct recovered UI components, event handlers, styles, and tests.
