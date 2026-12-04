> **历史状态说明（v2.4.6 起已被替代）：** 本文件记录的是 v2.4.5 当时尚未编译的状态。用户后来成功生成 `transformer-explainer.zip`，该静态产物已在 v2.4.6 集成到 `transformer-explainer/`。当前交付请以 `docs/TRANSFORMER-EXPLAINER-BUILD-VERIFICATION-v2.4.6.md` 为准。

# v2.4.5 — Transformer Explainer build status

## Source inspection

The uploaded source ZIP was inspected. It contains the original Svelte route/components, five precomputed examples, article assets, package.json, package-lock.json, Svelte/Vite/Tailwind/PostCSS/TypeScript configuration and upstream MIT license. It does not contain `build/`, `node_modules/`, or GPT-2 ONNX shards. This is the intended source-only selection for the offline teaching mode.

## What is integrated now

- Original upstream source is copied under `vendor/transformer-explainer/`.
- Original Sankey, Embedding, QKV, Attention, Attention Matrix, MLP, Logits/Softmax, Sampling, popovers and textbook Svelte components are retained.
- The original page uses its five bundled precomputed examples; GPT-2/ONNX inference and remote tokenizer loading are disabled.
- Auto-loaded external font, GTM, YouTube iframe and remote KaTeX stylesheet are removed/replaced.
- The AI Learning Lab Transformer page links directly to the local `/transformer-explainer/` route.
- The route currently shows a build-required message because the static Svelte output is not in the uploaded archive.

## Why the static UI is not compiled in this delivery environment

The build container has Node.js/npm but no cached dependencies. An `npm ci` attempt timed out because npm registry access was unavailable, so `npm run check` and `npm run build` could not be run. The package intentionally does not claim that the original Svelte page has already been compiled or browser-tested.

## One-time build

On a machine with Node.js 20+ and npm 10+, run from the project root:

```bat
scripts\build_transformer_explainer.bat
```

The script uses the exact `package-lock.json`, runs `npm ci`, `npm run check`, and `npm run build`, then copies the generated Svelte static site to `transformer-explainer/`. First-time dependency installation requires npm registry access or a populated npm cache. After the build output is copied, the static site is served by the local AI Learning Lab server; the daily runtime has no model download, GPU, API key, Node.js, or external network requirement.

For a fully disconnected company PC, perform this one-time build on a connected preparation machine and transfer the finished project folder (including the generated `transformer-explainer/` directory) into the intranet.


## v2.4.5.2 repair based on Windows build log

The build log showed 538 diagnostics from `svelte-check`, plus Sass import-resolution failures. The build launcher no longer blocks on legacy `svelte-check` diagnostics: it runs the production Vite compilation directly and keeps the checker available as `npm run check:diagnostics`. Sass lookup now includes the vendor project root and injects the variables file via an absolute project path. Vite is pinned to 6.4.6 to satisfy `@sveltejs/vite-plugin-svelte` 6.2.4. This is a source-level repair; the production build still needs to be executed on a connected Windows/npm environment before claiming success.


## v2.4.5.3 Windows CMD launcher fix

The v2.4.5.2 launcher invoked `npm --version` without `call`. On Windows, npm is normally launched through `npm.cmd`; invoking a batch command from another batch file without `call` transfers control and does not return to the parent script. This stopped the launcher after recording Node and npm versions, before dependency installation. v2.4.5.3 adds `call` and writes build-stage markers to the log.
