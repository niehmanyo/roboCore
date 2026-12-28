#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
python=python3
if [[ -x .venv/bin/python3 ]]; then python=.venv/bin/python3; fi
if ! "$python" -c 'import sys; sys.exit(sys.version_info < (3,10))'; then
    echo '需要 Python 3.10+，请检查 python3 或 .venv。'
    exit 1
fi
exec "$python" core.py --mobile --lan --open "$@"
