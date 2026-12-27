#!/bin/bash
# Mount only the newly built image at a unique path and detach only that mount.
set -euo pipefail
cd "$(dirname "$0")/.."
release="${1:-Build/Release}"
test -f "$release/Quizmas.dmg"
test -d "$release/Quizmas.app"
(cd "$release" && shasum -a 256 -c SHA256SUMS)
hdiutil verify -quiet "$release/Quizmas.dmg"
mount="$(mktemp -d "$PWD/Build/inspection.XXXXXX")"
hdiutil attach -quiet -readonly -nobrowse -noautoopen -mountpoint "$mount" "$release/Quizmas.dmg"
trap 'hdiutil detach -quiet "$mount"' EXIT
test "$(readlink "$mount/Applications")" = /Applications
cmp Documentation/Kurzstart.md "$mount/Kurzstart.md"
codesign --verify --deep --strict "$mount/Quizmas.app"
diff -qr "$release/Quizmas.app" "$mount/Quizmas.app" >/dev/null
for arch in arm64 x86_64; do
  xcrun lipo "$mount/Quizmas.app/Contents/MacOS/Quizmas" -verify_arch "$arch"
done
echo "Image matches the universal build."
