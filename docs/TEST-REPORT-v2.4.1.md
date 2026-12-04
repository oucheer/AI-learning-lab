# v2.4.1 Test Report

## Automated checks executed in the build environment

| Check | Result | Notes |
|---|---|---|
| `node --check app.js` | PASS | No JavaScript syntax errors |
| `python -m py_compile serve.py scripts/*.py` | PASS | Python utilities compile |
| `python scripts/doctor.py` | PASS | Home structure, six demo cards, local assets, IDs, Concept Registry, aliases and related terms |
| `python -m unittest discover -s tests -p 'test_*.py' -v` | PASS 13/13 | API guards and redesign regression tests |
| `python scripts/test_windows_launcher.py` | PASS 4/4 | BAT encoding, PowerShell encoding and no-Python launcher checks |
| `python scripts/test_supervisor.py` | PASS 3/3 | Windows process launch command construction checks |
| CSS parse via tinycss2 | PASS | 801 top-level rules; 0 parse errors |
| Local HTTP smoke test | PASS | `/`, `app.js`, `styles.css` returned HTTP 200 |
| ZIP integrity | PASS | Verified after packaging |

## Structural assertions

- The previous full teaching-demo SPA is the default homepage.
- No iframe shell or "opening local simulation" loading overlay remains.
- The homepage contains six experiment cards; the Concept Library is a separate page.
- Demo pages focus on controls, animated flows, intermediate values, traces and results.
- 73 concepts and 63 aliases are registered.
- All `data-concept` targets, alias targets and related-concept targets resolve.
- Registered terms in eligible static and dynamic text nodes are linked to the Concept Library.
- Inline concept links support mouse click, Enter and Space keyboard activation.
- No duplicate HTML IDs or missing local assets were found.

## Known verification limitations

- Playwright navigation to the local HTTP origin was blocked by the build container's browser policy (`net::ERR_BLOCKED_BY_ADMINISTRATOR`). No browser E2E success is claimed for this build.
- Windows PowerShell / .NET startup was statically checked but not executed on a physical Windows machine during this build.
- The portal remains a pure teaching simulation; the numeric values and visual effects are pedagogical data, not internal activations from a real model.
