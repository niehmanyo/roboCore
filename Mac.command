#!/bin/bash
set -e
cd "$(dirname "$0")"
if ! command -v python3 >/dev/null; then
  echo '请先安装 Python 3.10 或更高版本。'
  exit 1
fi
if ! python3 run.py --doctor; then
  if command -v ollama >/dev/null; then
    if ! ollama list >/dev/null 2>&1; then
      open -a Ollama || true
      for i in {1..12}; do
        if ollama list >/dev/null 2>&1; then break; fi
        sleep 1
      done
    fi
    if ollama list >/dev/null 2>&1 && ! ollama show qwen3:4b-instruct >/dev/null 2>&1; then
      read -r -p '下载 qwen3:4b-instruct（约 2.5 GB）？[y/N] ' choice
      if [[ "$choice" == y || "$choice" == Y ]]; then ollama pull qwen3:4b-instruct; fi
    fi
    python3 run.py --doctor || echo '模型未通过验收，以下会话请核对每次响应来源。'
  else
    echo '可从 https://ollama.com/download/mac 安装 Ollama。本次可直接体验本地规则。'
  fi
fi
exec python3 run.py
