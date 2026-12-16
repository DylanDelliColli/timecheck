#!/usr/bin/env bash
set -eu
cd "$(dirname "$0")"/../..
bash bench/art/check.sh
/snap/blender/current/blender --background --factory-startup -t 4 bench/frames/art/study.blend --python-exit-code 1 --python bench/art/render.py
