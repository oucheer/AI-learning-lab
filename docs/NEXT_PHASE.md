# Next Phase — v2.2 Chinese Guided Lab & Diagnostics

## Delivered

- Module-specific Chinese guide paths across Transformer, RAG, Agent Loop and Inference.
- Step instructions, observation cues and direct concept links.
- Local per-module guide progress persistence.
- Local environment page backed by a read-only runtime status API.
- Engine status now distinguishes source checkout, dependency readiness and live TCP port.
- Added API regression tests and updated browser E2E coverage.

## Recommended next development phase

1. After the user runs bootstrap, inspect real upstream startup logs and service health.
2. Run a model-resource readiness check for Transformer (tokenizer/model chunks) instead of treating the Vite port as full readiness.
3. Add RAG-Play's own local data-path tests: document import, splitting, embedding worker, semantic search and context assembly.
4. Implement a safe Simplified Chinese patch layer for upstream UI only where upstream architecture and license permit. Do not DOM-inject translations across iframe origin boundaries.
5. Add an explicit model selector/config page for Agent Loop; default to no auto-download and require user selection before pulling weights.
6. Upgrade RAG-Play to a supported patched Next.js version in a dedicated branch, then run build, e2e and dependency audit before any LAN exposure.
7. Run full upstream E2E tests on the target Windows machine.

## Acceptance boundary

The v2.2 guide and diagnostics are implemented and tested. Live upstream model inference, the user's Windows bootstrap, and Next.js upgrade remain unverified.
