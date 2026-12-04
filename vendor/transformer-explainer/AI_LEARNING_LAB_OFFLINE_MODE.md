# Transformer Explainer — AI Learning Lab Offline Integration

This directory contains the original Svelte source tree supplied for integration, based on `poloclub/transformer-explainer` (MIT License). The original visualization components are retained: Sankey, Embedding, QKV, Attention, AttentionMatrix, HeadStack, MLP, LinearSoftmax, ProbabilityBars, Sampling, popovers, textbook components, styles, and the five precomputed examples.

## Offline adaptations (limited to runtime boundary)

- The original `src/routes/+page.svelte` now starts directly from the repository's five bundled precomputed examples.
- The Hugging Face `AutoTokenizer.from_pretrained()` call is removed. A small decoder map is built from the bundled examples' input token IDs and precomputed next-token candidates.
- The ONNX model fetch and ONNX Runtime WASM CDN path are not invoked. The model weights are not included.
- The `onnxruntime-web` module is dynamically imported only by the unused live-inference function; the normal offline path never calls it.
- Google Fonts, KaTeX CDN CSS, Google Tag Manager, and the embedded YouTube iframe are removed from automatic page loading. KaTeX CSS is imported from the local npm package.
- The prompt input is restricted to the five bundled examples; temperature and sampling controls still recompute probabilities from each example's cached logits.
- A local `← AI Learning Lab` return link is added to the original top bar.

## Important behavior boundary

This is the original project UI and component/animation implementation, running in its precomputed-example mode. It does not run GPT-2 and does not accept arbitrary text for new model inference. Sankey flow, attention matrices, weight popovers, MLP, and next-token probability views are driven by the upstream project's bundled cached data.

## Build

From the AI Learning Lab root on Windows, run `scripts\build_transformer_explainer.bat`. Requirements: Node.js 20+ and npm 10+. First build requires dependencies from npm or a populated npm cache. The generated static app is copied to `transformer-explainer\`; after that, the AI Learning Lab local static server serves it without Node.js or network access.

The original upstream `LICENSE` file is retained in this directory. Do not remove it when redistributing.
