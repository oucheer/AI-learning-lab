# v2.4.5.4 — Windows Sass and SvelteKit sync repair

## What the user's build log established

- npm installed 521 packages successfully.
- Vite 6.4.6 started the production build.
- Compilation stopped while preprocessing `src/routes/+layout.svelte` because Sass could not parse the injected Windows drive-letter absolute path inside `@use`.
- SvelteKit also warned that `.svelte-kit/tsconfig.json` did not exist before build.

## Changes

1. Sass variables are now read by Node's filesystem API from the `src/styles/variables.scss` file and inlined into every component stylesheet. No Windows drive-letter path is emitted into Sass source, so Sass does not need to parse `D:/...` as a module URL.
2. The Windows build script explicitly runs the installed `svelte-kit.cmd sync` after `npm ci`, and verifies `.svelte-kit/tsconfig.json` before invoking Vite.
3. If both Vite and SvelteKit are already present in `node_modules`, the script reuses them and skips `npm ci`; a clean extraction still refreshes the lockfile and installs dependencies.
4. Failures continue to be captured in `logs/transformer-build.log` and the final 60 lines are shown in the terminal.

## Verification boundary

Static regression tests cover the Sass config, dependency pins, and build ordering. The actual Windows Vite production compilation remains unverified in this environment; it must be run on the user's Windows PC after extracting this package.
