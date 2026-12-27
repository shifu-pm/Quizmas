#!/bin/bash
# Never use a wildcard or a local quiz library for the distributed pack.
set -euo pipefail
cd "$(dirname "$0")/.."
target="${1:?Pass an absolute destination ending in .zip}"
[[ "$target" == /*.zip && ! -e "$target" ]] || exit 2
cd Quizzes/Demo
files=(Fragenkatalog.json Quizinfo.json bilder/03.svg bilder/12.svg)
for item in "${files[@]}"; do test -f "$item" && test ! -L "$item"; done
COPYFILE_DISABLE=1 /usr/bin/zip -q -X "$target" "${files[@]}"
/usr/bin/unzip -tqq "$target"
