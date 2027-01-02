#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
python3 tools/inputs.py --root .
npm run check
node render.mjs
python3 tools/qc.py out/gexu-1080x1920.mp4 --preset 9x16 --cover out/cover-9x16.jpg --out-dir out/qc/9x16
python3 tools/qc.py out/gexu-1080x1080.mp4 --preset 1x1 --cover out/cover-1x1.jpg --out-dir out/qc/1x1
