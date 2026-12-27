#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
export PATH="/opt/homebrew/bin:/usr/local/bin:/Applications/Ollama.app/Contents/Resources:$PATH"
export OLLAMA_HOST=127.0.0.1:11434
if ! python3 -c 'import sys;sys.exit(sys.version_info<(3,10))'; then
  echo '需要 Python 3.10+，请从 https://www.python.org/downloads/macos/ 安装。'; exit 1
fi
if [[ "${1:-}" == "--report" || "${1:-}" == "--help" ]]; then
  exec python3 -m benchmark.runner --open "$@"
fi
if ! command -v ollama >/dev/null; then
  echo '请安装并打开 https://ollama.com/download/mac ，然后重新运行。'; exit 1
fi
if ! ollama list >/dev/null 2>&1; then
  open -a Ollama || true
  for i in {1..20}; do
    if ollama list >/dev/null 2>&1; then break; fi
    sleep 1
  done
fi
ollama list
for tag in qwen3:4b-instruct qwen3:8b; do
  if ! ollama show "$tag" >/dev/null 2>&1; then
    echo "首次运行下载 ${tag}，两款合计约 7.7 GB"
    ollama pull "$tag"
  fi
done
echo "评测会卸载两款目标模型，请勿同时运行其他推理任务。"
if command -v caffeinate >/dev/null 2>&1; then
  exec caffeinate -i python3 -m benchmark.runner --open "$@"
fi
exec python3 -m benchmark.runner --open "$@"
