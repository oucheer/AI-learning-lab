#!/usr/bin/env bash
set -euo pipefail
INCLUDE_AGENT=0
if [[ "${1:-}" == "--include-agent" ]]; then INCLUDE_AGENT=1; fi
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
ENGINES="$ROOT/engines"
mkdir -p "$ENGINES"
command -v git >/dev/null || { echo '需要先安装 Git'; exit 1; }
command -v node >/dev/null || { echo '需要 Node.js LTS 22.12+、24.x 或 26.x（推荐 24 LTS）'; exit 1; }
node -e 'const [a,b]=process.versions.node.split(".").map(Number); if(!((a===22 && b>=12) || a===24 || a===26)) process.exit(1)' || { echo '需要 Node.js LTS 22.12+、24.x 或 26.x（推荐 24 LTS）'; exit 1; }
command -v npm >/dev/null || { echo '需要 npm >=10'; exit 1; }
npm -v | awk -F. '{if ($1 < 10) exit 1}' || { echo '需要 npm >=10'; exit 1; }
clone_repo(){ local name="$1" url="$2" path="$ENGINES/$1"; if [ -d "$path/.git" ]; then echo "[skip] $name 已存在"; elif [ -e "$path" ]; then echo "目录存在但不是 Git 仓库：$path"; exit 1; else git clone --depth 1 "$url" "$path"; fi; }
clone_repo transformer-explainer https://github.com/poloclub/transformer-explainer.git
clone_repo rag-play https://github.com/Kain-90/RAG-Play.git
clone_repo llm-inference-explained https://github.com/BrendanJamesLynskey/llm-inference-explained.git
(cd "$ENGINES/transformer-explainer" && npm ci --no-audit --no-fund)
(cd "$ENGINES/rag-play" && npm install --no-audit --no-fund)
corepack enable || true
corepack prepare pnpm@9.12.0 --activate
pnpm -v | awk -F. '{if ($1 < 9) exit 1}' || { echo '需要 pnpm >=9'; exit 1; }
(cd "$ENGINES/llm-inference-explained" && pnpm install --frozen-lockfile)
if [ "$INCLUDE_AGENT" -eq 1 ]; then
  command -v uv >/dev/null || { echo '需要先安装 uv，并准备 Python >=3.11'; exit 1; }
  clone_repo agent-loop-visualizer https://github.com/Agentic-System-Lab/agent-loop-visualizer.git
  (cd "$ENGINES/agent-loop-visualizer" && uv sync --locked --no-dev && touch .ailab-ready)
fi
echo 'Bootstrap 完成。运行 ./start_mac_linux.sh。'
echo '注意：RAG-Play 当前仅允许在本机回环地址使用；升级 Next.js 并回归验证前，不要对外暴露。'
echo 'Agent Loop Visualizer 可选：./scripts/bootstrap.sh --include-agent（需要额外 PyTorch 与模型权重）。'
