# v2.4.2 Test Report

## Summary

The demo execution engine and responsive layout checks passed in the current build environment.

## Automated checks

| Check | Result |
|---|---:|
| `node --check app.js` | PASS |
| `scripts/doctor.py` | PASS |
| `tests/` Python unit tests | 18/18 PASS |
| `scripts/` Windows launcher static tests | 7/7 PASS |
| ZIP integrity | PASS (verified after final packaging) |

## Browser interaction checks (Chromium + Playwright)

| Area | Verified behavior | Result |
|---|---|---:|
| Transformer outer flow | All 6 stages render | PASS |
| Embedding lookup | Token ID lookup and vector row view | PASS |
| Position mechanism | Position vector and element-wise addition | PASS |
| Attention | Q/K/V projection, raw QK scores, causal mask, Softmax weights, weighted V sum | PASS |
| MLP / FFN | W1 weighted sum, 6 neuron activations, tanh, W2 projection + residual | PASS |
| Output projection | Raw Logits and Softmax probabilities shown separately | PASS |
| Decode | Top-K, temperature scaling, Softmax, sampling and loop-back | PASS |
| Prompt | Prompt change re-runs tokenizer and updates Transformer sequence | PASS |
| RAG | 7 chunks generated, 7 vectors generated, retrieval score details rendered | PASS |
| Agent | Runtime state changes when trace step advances | PASS |
| Inference | Scheduler/Prefill/KV Cache/Decode stage transitions; one token appended | PASS |
| Knowledge | Term click navigates to related concept; glossary search works | PASS |
| JavaScript page errors | 0 desktop + 0 mobile | PASS |

## Mobile layout

Checked at 390px viewport width:

| Page | body scrollWidth | clientWidth | Result |
|---|---:|---:|---:|
| Home | 390 | 390 | PASS |
| Prompt / Token | 390 | 390 | PASS |
| Transformer | 390 | 390 | PASS |
| RAG | 390 | 390 | PASS |
| Agent | 390 | 390 | PASS |
| Inference | 390 | 390 | PASS |
| Evolution | 390 | 390 | PASS |
| Knowledge | 390 | 390 | PASS |

## Test environment limitations

- Playwright loaded the actual local app source with CSS/JS inlined through `page.set_content`. The environment blocks navigation to local HTTP URLs with an administrative browser URL policy, so this is browser interaction testing, not a local-server navigation test.
- Windows launcher static tests passed. A Windows 10/11 machine test is not available in this environment and must be checked on the target PC.
- All calculations in this release are deterministic teaching simulations using fixed small matrices. No real pretrained model is loaded or invoked.


## Visual evidence

The following captured views are included in `docs/screenshots/v2.4.2/`:

- `attention-qk.png`: raw Query-Key score matrix.
- `attention-masked-softmax.png`: causal mask and normalized attention weights.
- `attention-weighted-v.png`: attention weights multiplying Value vectors.
- `mlp-weighted-sum.png` / `mlp-tanh.png`: MLP first projection and nonlinear activation.
- `logits.png`: vocabulary logits and sampling panel.
- `mobile-transformer.png`: narrow-screen Transformer layout.

A full-page Transformer capture is also supplied alongside the release as `ailab-v242-transformer-qk-preview.png`.
