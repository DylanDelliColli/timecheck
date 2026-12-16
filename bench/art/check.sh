#!/usr/bin/env bash
set -eu
cd "$(dirname "$0")"/../..
mkdir -p bench/frames/art
node --input-type=module -e 'import {dimensions} from "./bench/mechanics.js"; console.log(JSON.stringify(dimensions))' >bench/frames/art/input.json
/snap/blender/current/blender --background --factory-startup -t 4 --python-exit-code 1 --python bench/art/test_study.py -- "$@"
