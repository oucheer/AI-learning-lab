# v2.4.2 — Logic-driven demo execution

## Goal

Replace decorative left-to-right progress animation with visible, deterministic teaching computations. The site remains an offline teaching simulator: it does not load model weights, call an LLM, or require a GPU/API key/network access.

## Transformer: one shared computation snapshot

The Transformer teaching path uses one deterministic 4-dimensional toy network with fixed matrices. The six outer stages are navigational groupings; the internal-operation controls below the panel header are where each mathematical action is executed and revealed. The same snapshot feeds all stage views so intermediate values stay consistent when the selected token changes.

The simplified forward path is:

1. Token ID → Embedding row lookup.
2. Position index → positional vector → element-wise addition (`X = E + P`).
3. Linear projection (`Q = XWq`, `K = XWk`, `V = XWv`).
4. Scaled dot-product score (`QKᵀ / √dₖ`).
5. Causal mask (future positions are unavailable).
6. Softmax over visible scores.
7. Weighted sum of Value vectors (`Σ aᵢⱼVⱼ`) to produce a context vector.
8. Residual + feed-forward input.
9. First projection (`W₁x`) and `tanh` activation.
10. Second projection (`W₂h`) plus residual.
11. Vocabulary projection to raw logits.
12. Softmax to probabilities.
13. Top-K filtering.
14. Temperature scaling.
15. Softmax over remaining candidates.
16. Sampling one next token.
17. Append the sampled token and loop back for another prediction.

For beginner-friendly operation, the page groups these into six outer stages and exposes 17 internal calculation actions. The internal controls show an action label, previous/next controls, and a distinct view for each operation. Matrix cells, vectors, neuron activations, probability bars and selected tokens animate from their calculated values.

### What can be changed

- Change the Prompt in the Token page; the token sequence and the deterministic toy vectors are recalculated.
- Select a different token in the Attention stages; Q/K scores, masked weights and the weighted Value sum recalculate for the selected Query.
- Change Temperature and Top-K in the Decode stage; candidate filtering and sampling distribution are recomputed.
- Replay any internal action to replay its value animations.

### Boundaries

This is not GPT-2 or another pretrained checkpoint. The model dimensions and fixed teaching weights are deliberately small so a learner can inspect every value. Token IDs are illustrative IDs, and the vocabulary projection is a simplified teaching projection. The mathematical operations are actually executed in JavaScript using the fixed matrices; the values are not claimed to be the internal activations of a production LLM.

## RAG

RAG processing is executed as sequential teaching operations rather than computing all artifacts first and only changing a label:

1. Load source text and show basic file/text statistics.
2. Clean text and show before/after output and cleaning log.
3. Create chunk artifacts with source ranges and overlap metadata.
4. Encode chunks sequentially using the deterministic teaching encoder and reveal each vector.
5. Write records containing ID, vector, original chunk text and metadata into the teaching vector store.
6. Query the store and show semantic/lexical/composite score details and Top-K results.

The teaching encoder does not call a real embedding model. The purpose is to reveal the data transformations and relationships between each stage.

## Agent

Agent execution displays one trace event at a time. A runtime snapshot changes with the selected event: goal, current context, tool/action, observation, policy/budget, trace record and result. The same task narrative is used through the selected Agent engineering level. This is a deterministic teaching trace, not a live model/tool run.

## Inference

The inference teaching flow exposes scheduler, prefill, KV cache write/recompute, decode loop and resource release as separate scenes. Decode appends one illustrative token per click. Resource figures are estimates derived from the configured teaching parameters, not hardware measurements.

## Responsive correction

At widths <=650px, the Transformer workbench now uses a `minmax(0, 1fr)` track and constrained children. This prevents the horizontally scrollable six-node flow from expanding the entire grid to its min-content width. The flow remains horizontally scrollable inside its own panel.

## Verification performed

- `node --check app.js`.
- Python static diagnostics (`scripts/doctor.py`).
- Python unit tests under `tests/` and `scripts/`.
- Chromium + Playwright with the application's HTML, CSS and JS inlined using `page.set_content` (the test host blocks browser navigation to local HTTP URLs).
- Verified all six Transformer outer stages and all 17 internal actions produce distinct views.
- Verified the causal mask, raw QK score table, Softmax weights, weighted-V terms, six MLP neurons, raw Logits/probability split, Top-K/temperature/sample steps.
- Verified Prompt re-tokenization, RAG chunk/vector creation and retrieval scoring, Agent trace state changes, Inference prefill/KV-cache/decode steps, concept navigation and glossary search.
- Verified no page errors and no horizontal page overflow at 390px for home, Token, Transformer, RAG, Agent, Inference, Evolution and Knowledge pages.

The browser test uses an in-memory HTML document rather than navigating to the project's local HTTP URL because the current execution environment has an administrative URL blocklist. The test still executes the actual project HTML, CSS and JavaScript in Chromium. Windows 10/11 startup remains a separate user-machine check; this release does not claim that Windows was tested on the user's PC.
