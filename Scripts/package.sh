#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
release="$(readlink Build/Release)"
case "${1:-local}" in
  local) ;;
  --developer-id)
    : "${QUIZMAS_SIGN_IDENTITY:?Set the full Developer ID Application identity}"
    [[ "$QUIZMAS_SIGN_IDENTITY" == "Developer ID Application: "* ]] || exit 2
    signed="$(mktemp -d "$PWD/Build/distribution.XXXXXX")"
    ditto --noextattr --noqtn "$release/Quizmas.app" "$signed/Quizmas.app"
    release="$signed"
    codesign --force --options runtime --timestamp --sign "$QUIZMAS_SIGN_IDENTITY" "$release/Quizmas.app"
    ;;
  *) exit 2 ;;
esac
app="$release/Quizmas.app"
stage="$(mktemp -d "$PWD/Build/image.XXXXXX")"
test ! -e "$release/Quizmas.dmg"
codesign --verify --deep --strict "$app"
for arch in arm64 x86_64; do
  xcrun lipo "$app/Contents/MacOS/Quizmas" -verify_arch "$arch"
done
pack="$app/Contents/Resources/Startquiz.zip"
test "$(unzip -Z1 "$pack" | wc -l)" -eq 4
for file in Fragenkatalog.json Quizinfo.json bilder/03.svg bilder/12.svg; do
  unzip -p "$pack" "$file" | cmp - "Quizzes/Demo/$file"
done
test "$(find "$app" -iname '*.zip' | wc -l)" -eq 1
test -z "$(find "$app" \( -name '*.json' -o -name '*spielstand*' -o -name 'Tests' -o -name '.DS_Store' \) -print)"
ditto --noextattr --noqtn "$app" "$stage/Quizmas.app"
ln -s /Applications "$stage/Applications"
cp Documentation/Kurzstart.md "$stage/Kurzstart.md"
hdiutil create -quiet -size 32m -volname Quizmas -srcfolder "$stage" -fs HFS+ -format UDZO "$release/Quizmas.dmg"
if [[ "${1:-local}" == --developer-id ]]; then
  codesign --timestamp --sign "$QUIZMAS_SIGN_IDENTITY" "$release/Quizmas.dmg"
  codesign --verify --strict "$release/Quizmas.dmg"
  echo "Signed output: ${release##*/}. Not yet notarized."
fi
hdiutil verify -quiet "$release/Quizmas.dmg"
(cd "$release" && shasum -a 256 Quizmas.dmg > SHA256SUMS && shasum -a 256 -c SHA256SUMS)
