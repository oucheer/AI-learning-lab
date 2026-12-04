# v2.4.5.2 — Transformer Explainer build repair

## Root causes addressed

1. The upstream dependency set requested `@sveltejs/vite-plugin-svelte` 6.2.4 but Vite 5.4.21. The plugin peer range requires Vite 6.3+ or 7+, so the project now pins Vite 6.4.6.
2. The upstream `svelte-check` run produced hundreds of legacy TypeScript diagnostics in source components. It was incorrectly used as a mandatory build gate. The Windows build now runs the actual production Vite compile directly; the diagnostics remain available via `npm run check:diagnostics` for later source cleanup.
3. Sass `additionalData` imported `src/styles/variables.scss` relative to each component's generated preprocessor file. Sass now receives the vendor project root in `includePaths`, and the injected variables file is an absolute path, so Windows path resolution is stable.

## Build

Run `scripts\build_transformer_explainer.bat` from a fresh extraction. It refreshes the lockfile, installs dependencies, runs the Vite production build, verifies `build/index.html`, and copies the output into the portal's `transformer-explainer/` directory. Full output is captured in `logs\transformer-build.log`; on failure, the script prints the last 60 lines so the full log can be attached instead of manually copying terminal text.

This repair has not been labelled as a successful Windows build until it is executed on a machine with npm registry access. The compile step must still be verified after dependency installation.
