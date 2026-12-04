# Integration Status — 2026-12-01 (v2.2)

## v2.2 implementation

- [x] Added four-step Simplified Chinese operating guides for Transformer, RAG-Play, Agent Loop Visualizer and LLM Inference Explained.
- [x] Guide steps include an explicit operation, observation target and linked concept.
- [x] Per-module guide completion is persisted locally; no account or cloud sync.
- [x] Added Environment & Engine Status view.
- [x] Added read-only `GET /api/status`, distinguishing source checkout, dependencies ready and TCP port online.
- [x] The status API only reports local service metadata; it does not expose log contents, file paths, PIDs, environment variables or model credentials.
- [x] Protected `engines/`, `logs/`, `scripts/`, dot-directories and traversal paths remain blocked from static HTTP access.
- [x] Added standard-library tests for status API payload, engine readiness and private path blocking.

## Browser verification

- [x] Transformer guide: step navigation, local progress, concept modal.
- [x] RAG, Agent Loop and Inference each render their own guide.
- [x] Environment page reads the local API and renders four engine cards.
- [x] Mobile viewport 390px has no horizontal overflow.
- [x] No page-level JavaScript errors in the tested flow.

## Still not verified

- [ ] Live upstream source directories and dependencies on the user's Windows installation.
- [ ] True GPT-2 inference in Transformer Explainer.
- [ ] RAG-Play local embedding and retrieval after dependency installation.
- [ ] Agent Loop Visualizer with an actual chosen model and weights.
- [ ] RAG-Play Next.js upgrade and full security regression.

The current build environment cannot resolve GitHub from its shell; the upstream engines are still downloaded by `scripts/bootstrap.ps1` on the target computer. The browser tests in this package validate the portal and its integration contract, not the upstream inference models.
