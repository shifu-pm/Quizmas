#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
node Scripts/check-public.mjs
node --test Tests/*.test.mjs
for script in Scripts/*.sh Tests/*.sh; do bash -n "$script"; done
for script in Web/*.js Engine/*.mjs Scripts/Art/*.mjs Tests/*.mjs; do node --check "$script"; done
plutil -lint Info.plist
bash Scripts/build.sh test
bash Tests/native.sh
if [[ "${1:-}" == --webkit ]]; then node Tests/mac-round.mjs --fast; fi
bash Scripts/build.sh release
bash Scripts/package.sh
