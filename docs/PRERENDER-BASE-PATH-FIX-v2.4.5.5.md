# v2.4.5.5 — SvelteKit prerender base-path fix

## Cause

The Transformer Explainer is built with `kit.paths.base = "/transformer-explainer"`. Its top bar contained a normal same-origin anchor to `/` to return to the parent AI Learning Lab portal. During prerender crawling, SvelteKit followed that anchor and correctly rejected `/` because it is outside the configured base path.

## Fix

- Replaced the parent-portal root anchor in `Topbar.svelte` with a button that navigates to `/` on click. It remains a working user action but is not treated as a prerender crawl target.
- Applied the same adjustment to `Header.svelte` so no dormant/upstream header component retains the same root-link trap.
- Kept the configured base path and prerender error behavior intact. No 404 is suppressed; genuine broken internal links will still fail the build.

## Apply

Unzip the hotfix into the project directory that contains the `ai-learning-lab` folder, overwriting the two component files. Then rerun `ai-learning-lab\scripts\build_transformer_explainer.bat`. Existing `node_modules` are retained and should be reused by the build script.

## Verification boundary

Static source checks confirm there are no remaining literal `href="/"` links under `src` in the vendored app and that both replacement buttons navigate to `/`. The full Vite production build still needs to be confirmed on the user's Windows machine; this patch has not been run through the user's local dependency installation.
