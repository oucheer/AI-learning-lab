# Browser E2E Report — AI Learning Lab v2.2

Date: 2026-12-01
Browser: Chromium (headless), Playwright
Target: local portal at `127.0.0.1:8765`

## v2.2 Result

**PASS** for the new Chinese guided workflows, local runtime diagnostics API and mobile layout.

| Scenario | Result | Notes |
|---|---|---|
| Transformer guided steps | PASS | Four steps visible; Next updates current step and local completion count. |
| Guide concept link | PASS | Opens the matching concept modal. |
| RAG guided steps | PASS | RAG-specific document / chunk / embedding / retrieval guide is shown. |
| Agent Loop guided steps | PASS | Agent-specific model / tool / observation / stop-condition guide is shown. |
| Inference guided steps | PASS | Prefill / KV Cache / quantization / throughput guide is shown. |
| Environment status | PASS | `/api/status` returns four registered engines; four cards render. |
| Local API status | PASS | HTTP 200, JSON, loopback-only flag and selected portal port. |
| Mobile layout | PASS | At 390px viewport, `scrollWidth === clientWidth === 390`. |
| JavaScript errors | PASS | No `pageerror` events in the tested navigation. |

## API / server tests

- `python -m py_compile serve.py scripts/supervisor.py scripts/doctor.py` — PASS
- `python scripts/doctor.py` — PASS
- `python -m unittest discover -s tests -v` — PASS
- Status API reports checkout and dependency readiness separately.
- Static HTTP still denies `/scripts/`, `/engines/`, `/logs/`, `/.git/` and hidden paths.

## Scope limits

These tests do not prove any upstream repository has been cloned or that a model has loaded. The current execution environment cannot resolve GitHub from its shell; real upstream engine install and model inference must be validated on the target Windows machine after bootstrap.

Screenshots:

- `docs/screenshots/portal-home-v22.png`
- `docs/screenshots/transformer-guide-v22.png`
- `docs/screenshots/environment-v22.png`
- `docs/screenshots/mobile-v22.png`

## v2.2.2 Embedding pipeline result

**PASS** for both teaching paths using the local fallback module, rendered with Chromium + Playwright. HTML, CSS and JS were loaded inline in the browser harness to avoid the container's local-URL navigation policy.

| Scenario | Result | Notes |
|---|---|---|
| LLM Token Embedding route | PASS | Seven stages: text, tokenization, IDs, matrix lookup, position, input tensor, Transformer handoff. |
| Embedding Matrix lookup | PASS | Eight token rows × eight visible dimensions; selected row values shown as numeric vector and bars. |
| Position mechanism | PASS | Position vector table and Token + Position input matrix shown. |
| RAG Sentence Embedding route | PASS | Eight stages: Chunk, tokenization, IDs, lookup, encoder, pooling, normalization and vector-store record. |
| Mean / CLS Pooling | PASS | Switching pooling changes the output vector. |
| L2 normalization | PASS | Final vector norm measured at 0.99998 (rounding tolerance). |
| 3D projection | PASS | Points are derived from the current 8D vector values; no independent random sphere coordinates. |
| Concept modal | PASS | Embedding Matrix concept opens from the new learning card. |
| Mobile layout | PASS | At 390px viewport, `scrollWidth === clientWidth === 390`. |
| JavaScript errors | PASS | No `pageerror` events during the tested flow. |

Numerical embeddings, token IDs and the compact encoder mixing step are explicitly labeled as fixed teaching simulations. They are not live outputs from production model weights.

Screenshots:

- `docs/screenshots/embedding-pipeline-llm-matrix.png`
- `docs/screenshots/embedding-pipeline-rag-final.png`
- `docs/screenshots/embedding-pipeline-3d.png`

## Python tests

- `python -m pytest -q tests` — 3 passed, 4 subtests passed.
- `node --check app.js` — PASS.
- `python -m py_compile serve.py scripts/*.py` — PASS.
