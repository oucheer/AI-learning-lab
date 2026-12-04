# Open Source Notices — AI Learning Lab v2.1

本文件说明本项目拟集成的上游项目与复用边界。上游仓库可能继续变更；重新分发前必须重新核对对应 commit 的许可证与 NOTICE。

## 1. Transformer Explainer

- Repository: https://github.com/poloclub/transformer-explainer
- License: MIT
- Integration: independent local Vite/SvelteKit service, iframe mounted by the portal.
- Required notice: distribute the upstream `LICENSE` with any copied or modified code. Keep copyright and permission text.
- Repository package requires Node.js >=20 and npm >=10; browser model execution uses ONNX Runtime Web.

## 2. RAG-Play

- Repository: https://github.com/Kain-90/RAG-Play
- License: MIT
- Integration: independent local Next.js service.
- Required notice: preserve upstream `LICENSE` when redistributing copied or modified portions.
- The upstream `package.json` currently pins Next.js 14.2.16. As of 2026-12-01, Next.js 14 is outside the supported-version table; official security advisories list high-severity issues affecting older App Router versions. Keep this module bound to `127.0.0.1` only; do not expose the unmodified upstream dev server to a LAN or the public Internet. Before any wider deployment, upgrade the RAG-Play app to a currently supported, patched Next.js line and run its full regression suite.
- Upstream README distinguishes checked features from roadmap items. Do not describe roadmap items as already implemented.

## 3. Agent Loop Visualizer

- Repository: https://github.com/Agentic-System-Lab/agent-loop-visualizer
- License: Apache License 2.0.
- Integration: optional independent Streamlit service.
- Required notice: include Apache-2.0 license text, preserve existing copyright/patent/trademark/attribution notices, mark modified files, and include upstream NOTICE when present.
- Runtime requirements include Python >=3.11, Streamlit, PyTorch and Transformers. Model weight files are not redistributed by this portal.
- Code execution / sandbox features are not enabled by the portal itself; keep high-risk features disabled unless isolated and explicitly reviewed.

## 4. LLM Inference Explained

- Repository: https://github.com/BrendanJamesLynskey/llm-inference-explained
- License field in upstream `package.json`: MIT. Verify and include the repository `LICENSE` before redistributing source or built artifacts.
- Integration: independent Next.js / pnpm service.
- The upstream README links to related repositories and simulator material; those linked assets have their own licenses and are not presumed to be covered by this repository's MIT license.

## 5. Token Trails — reference only by default

- Repository: https://github.com/meyowu/llm-visualizer-token-trails
- Code: MIT, copyright Zhehao Wu (2026).
- Explanatory content (captions, notes, questions, glossary definitions, translations, drawings and logo): CC BY-NC 4.0 according to the upstream LICENSE.
- Third-party fonts, GPT-2 merge rules and model-derived numbers keep their own licenses; see upstream NOTICE.
- This project does not bundle Token Trails by default. The code license does not convert the separately licensed non-commercial educational content to MIT.

## 6. Waku Agent — architecture reference only

- Repository: https://github.com/ShenSeanChen/waku-agent
- Upstream license boundary: repository root MIT covers the source except `hosted/`; `hosted/` has a separate Elastic License 2.0 notice; Waku brand assets are separately excluded from MIT.
- The portal links to the source as a code-reading case study; it does not copy `hosted/` or Waku branding.

## 7. The RAG Explainer — design reference only

- Repository: https://github.com/rudra2027/The-RAG-Explainer
- No explicit repository license has been verified for this integration. Do not copy, modify, bundle, or redistribute its code until an explicit license or author permission is confirmed.
- Feature ideas such as Hybrid Retrieval, RRF, Reranking, HyDE and evaluation may be independently implemented from public technical descriptions; do not copy source or expressive documentation.

## 8. General distribution rule

- Keep each upstream repository in its own `engines/<name>` directory.
- Do not copy source across repositories unless the license and notices are preserved.
- Run a dependency-license audit before publishing a combined distributable.
- Do not bundle model weights, credentials, private datasets, fonts, or third-party copyrighted course materials without separately confirming rights.


## Transformer Explainer (direct source integration)
- Repository: https://github.com/poloclub/transformer-explainer
- License: MIT; full upstream LICENSE retained at `vendor/transformer-explainer/LICENSE`.
- Reused source: original Svelte components, routes, state, animation utilities, textbook components, article assets and five precomputed examples.
- Local adaptations: disable live-model/tokenizer fetch; remove automatic external fonts, analytics and video iframe; add a local return link and offline example-mode notice.
