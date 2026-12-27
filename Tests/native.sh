#!/bin/bash
set -eu
cd "$(dirname "$0")/.."
export QUIZMAS_TEST="$(mktemp -d "$PWD/Build/test.XXXXXX")"
ditto -c -k --norsrc --keepParent Tests/Fixture "$QUIZMAS_TEST/Test.zip"
app="$(readlink Build/Testing)"
test "$(plutil -extract CFBundleIdentifier raw "$app/Contents/Info.plist")" = local.quizmas.isolatedtest
"$app/Contents/MacOS/Quizmas"
