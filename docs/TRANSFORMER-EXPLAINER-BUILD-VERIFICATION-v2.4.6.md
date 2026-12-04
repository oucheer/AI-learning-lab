# Transformer Explainer static integration verification — v2.4.6

## Source artifact

- Input archive: user-provided `transformer-explainer.zip`.
- ZIP integrity: passed (`ZipFile.testzip()` returned `None`).
- Archive entries: 93 (including directory entries).
- Regular files: 85.
- Uncompressed file bytes: 34,306,857 (about 32.7 MiB).
- Entry page: `transformer-explainer/index.html` (45,446 bytes).

## Integration

- Extracted the archive's `transformer-explainer/` tree into the project root at `ai-learning-lab/transformer-explainer/`.
- In v2.4.6, the native Transformer teaching page was accidentally hidden and the upstream route was placed in that page. This was corrected in v2.4.7: the native page is visible again and the upstream route is now a separate Model page.
- The generated entry page bootstraps SvelteKit from relative `./_app/immutable/...` paths and declares the deployment asset base `/transformer-explainer`.
- The static server's MIME mapping now returns `.wasm` as `application/wasm`.
- The original MIT license remains in `vendor/transformer-explainer/LICENSE`; source is retained separately from the compiled static output.

## Static validation

- 119 local HTML/CSS/JS references were checked; 0 missing files.
- Bundled KaTeX fonts and five article images are present.
- One local ONNX Runtime WebAssembly binary is present (23,696,346 bytes). No GPT-2 model weights are present in the compiled archive.
- No external scripts, CSS files, or auto-loaded remote image URLs were found among the entry page's local `src`/`href` resources. External URLs that remain in the article are hyperlinks, citations, metadata, or attribution; they are not required for the static app shell to load.
- A SvelteKit version check may request the local `/transformer-explainer/_app/version.json`; this is a same-origin local resource.

## Project regression checks

- `node --check app.js`: passed.
- `python scripts/doctor.py`: passed; reports `BUILD READY`.
- `python -m unittest discover -s tests -p "test_*.py"`: 27/27 passed.
- `python scripts/test_windows_launcher.py`: 5/5 passed.
- `python scripts/verify_transformer_static_build.py`: passed; 119 local references checked, 0 missing; 85 files in the compiled route.
- Local HTTP smoke requests for `/`, `/transformer-explainer/`, SvelteKit version JSON, entry JS, article image, and WASM resource: 6/6 returned HTTP 200.
- Windows PowerShell static file server now declares `.wasm` as `application/wasm`.

## Validation boundary

The current sandbox blocks Chromium navigation to local HTTP and `file://` addresses (`ERR_BLOCKED_BY_ADMINISTRATOR`), so browser E2E could not be executed here. Local HTTP smoke requests and static resource-reference checks passed, but these are not a substitute for interactive browser verification. On Windows, start the portal and open `/transformer-explainer/`; verify the visualization appears, token/input controls respond, and no missing-resource errors appear in DevTools.
