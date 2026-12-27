#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
MODE=${1:-release}
case "$MODE" in release|test) ;; *) echo "Use test or release" >&2; exit 2;; esac
if [[ -z "${DEVELOPER_DIR:-}" ]] && ! xcrun --find actool >/dev/null 2>&1; then
  export DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer
fi
export COPYFILE_DISABLE=1
toolchain="$(xcrun --find swiftc)"
sdk="$(xcrun --show-sdk-path)"
mkdir -p Build
work="$(mktemp -d "$PWD/Build/compile.XXXXXX")"
app="$work/Quizmas.app"
out="$app/Contents"
res="$out/Resources"
mkdir -p "$res/Lizenzen" "$out/MacOS" "$work/Quizmas.iconset"
cp Info.plist "$out/"
xcrun actool Assets/Assets.xcassets --platform macosx --target-device mac \
  --minimum-deployment-target 13.5 --accent-color AccentColor --compile "$res" \
  --output-partial-info-plist "$work/Accent.plist" --output-format human-readable-text
test -s "$res/Assets.car"
accent="$(plutil -extract NSAccentColorName raw "$work/Accent.plist")"
test "$accent" = AccentColor
plutil -insert NSAccentColorName -string "$accent" "$out/Info.plist"
mkdir -p "$res/Web/art"
cp Web/{index.html,remote.html,design.css,remote.css,app.js,fireworks.js,presentation.js,profiles.js,remote.js,themes.js} "$res/Web/"
cp Web/art/{0..15}.jpg Web/art/gala-{0..15}.jpg Web/art/{nacht,silvester,silvester-hoch}.jpg Web/art/{sans,serif,script}.woff2 "$res/Web/art/"
bash Scripts/demo.sh "$res/Startquiz.zip"
cp Assets/Rechercheauftrag.md "$res/"
cp Assets/Lizenzen/{cormorant-garamond,dm-sans,pinyon-script}.txt LICENSE THIRD_PARTY_NOTICES.md "$res/Lizenzen/"
sed -e '/^import .*node:crypto/d' -e 's/^export //' Engine/spiel.mjs > "$res/Engine.js"
cat Engine/Bridge.js >> "$res/Engine.js"
xcrun swift Assets/Icon.swift "$work/Quizmas.iconset"
iconutil --convert icns "$work/Quizmas.iconset" -o "$res/Quizmas.icns"
compile() {
  local arch=$1;shift
  "$toolchain" -sdk "$sdk" -swift-version 5 -target "$arch-apple-macos13.5" -module-name Quizmas -import-objc-header Sources/Archive.h -larchive Sources/*.swift "$@" -o "$work/$arch"
}
if [ "$MODE" = test ]; then
  plutil -replace CFBundleIdentifier -string local.quizmas.isolatedtest "$out/Info.plist"
  native="$(uname -m)"
  compile "$native" -D TEST_BUILD Tests/Native.swift
  cp "$work/$native" "$out/MacOS/Quizmas"
else
  compile arm64 -O &
  pid=$!
  compile x86_64 -O
  wait "$pid"
  xcrun lipo -create "$work/arm64" "$work/x86_64" -output "$out/MacOS/Quizmas"
fi
xattr -cr "$app"
codesign -s - --timestamp=none --force "$app"
codesign --verify --deep --strict "$app"
if [ "$MODE" = test ]; then
  ln -sfn "$app" Build/Testing
else
  dest="$PWD/Build/release-$(date +%Y%m%d-%H%M%S)"
  mkdir "$dest"
  mv "$app" "$dest/"
  ln -sfn "$dest" Build/Release
fi
