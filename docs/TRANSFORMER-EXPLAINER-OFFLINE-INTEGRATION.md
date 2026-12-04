> **版本更新：** 本文件的 Build state 段落记录的是 v2.4.5 历史状态。v2.4.6 已包含用户本机成功构建的静态 bundle；不需要按下文步骤执行首次构建即可运行。当前验证结果请查看 `TRANSFORMER-EXPLAINER-BUILD-VERIFICATION-v2.4.6.md`。

# Transformer Explainer — direct upstream source integration

## What is included

The user's selected upstream source files are vendored without reimplementing their visualization: original Svelte route and components (Sankey, Embedding, QKV, Attention, Attention Matrix, MLP, Logits/Softmax, Sampling, popovers and textbook components), five cached examples, article assets, package lock/configuration and MIT license. The portal's Transformer page links directly to `/transformer-explainer/`.

## Offline teaching adaptation

The upstream page is configured to use the five precomputed examples shipped in `src/constants/examples/`. The runtime GPT-2/ONNX inference route and automatic remote tokenizer loading are disabled. The visualization components and their original animation logic remain the upstream source. The app's automatically loaded Google Font, GTM and remote KaTeX stylesheet were removed/replaced with local dependencies. External reference links remain clickable, but are not requested automatically.

## Build state

This package contains the original source, not a compiled Svelte `build/` directory. The current build container could not reach npm registry and has no npm dependency cache, so `npm ci`, `npm run check`, and `npm run build` could not be completed here. The route currently displays a clear build-required notice rather than falsely claiming the upstream UI is ready.

To produce the static app, run `scripts\build_transformer_explainer.bat` from the project root on a computer with Node.js 20+ and npm 10+, plus npm registry access or a populated npm cache. It runs the original lockfile install, checks and Svelte static build, then copies `vendor/transformer-explainer/build/` into `transformer-explainer/`. Once that build output exists, the app is served as local static files; day-to-day viewing requires no internet, model weights, GPU, or Node.js.

## License and attribution

The upstream MIT license is preserved at `vendor/transformer-explainer/LICENSE` and copied to `licenses/TRANSFORMER-EXPLAINER-MIT.txt`. Upstream source: https://github.com/poloclub/transformer-explainer. Keep the copyright and permission notice with redistributed substantial portions.
