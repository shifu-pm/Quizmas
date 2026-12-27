# Release checklist · 1.8.0

This is a maintainer procedure, not an automatic deployment. The default build and CI create only local, ad-hoc signed packages. No workflow publishes, notarizes or uploads artifacts.

## Local gate

1. Inspect the exact Git tree and author metadata. Exclude development history, real packs, player data and local configuration. Confirm the demo and screenshots contain only public material.
2. Resolve redistribution permission for the original winter background, base portraits, derived illustrations, logo and screenshots. Confirm the font notices travel with the app. If permission is unavailable, replace the affected content before sharing. Update [notices](../THIRD_PARTY_NOTICES.md) accordingly.
3. From a clean checkout run `bash Scripts/verify.sh`. Run the optional WebKit suite as described in [CONTRIBUTING](../CONTRIBUTING.md). Run `bash Scripts/inspect-dmg.sh` on a Mac. Check both architecture slices. Do not call a cross-build an Intel hardware test.
4. Test a real Mac, phone and second screen on a private Wi-Fi network. Check fresh installation, import, resume, remote pairing, reconnection, projector, keyboard and a full game. Check Intel separately when available.
5. Confirm the version in Info.plist, package.json, changelog and release notes. Check the bundle identifier against the intended signing account before freezing a release.

## Distribution gate

Perform these steps only after approval to contact Apple. Use a valid Developer ID Application identity and a local Keychain profile for notarization. Never store private keys or account credentials in this repository.

1. Set `QUIZMAS_SIGN_IDENTITY` in the shell to the full local signing identity. Run `bash Scripts/package.sh --developer-id` after a fresh release build. This creates a separate distribution folder and contacts Apple's timestamp service. It does not submit the package.
2. In the printed distribution directory, use `xcrun notarytool submit Quizmas.dmg --keychain-profile "$PROFILE" --wait` with your configured profile. Stop unless the result is Accepted.
3. Run `xcrun stapler staple Quizmas.dmg`, then `xcrun stapler validate Quizmas.dmg`. Verify with `spctl -a -t open --context context:primary-signature -vv Quizmas.dmg`. Recompute SHA256SUMS **after** stapling with `shasum -a 256 Quizmas.dmg > SHA256SUMS`.
4. From the root run `bash Scripts/inspect-dmg.sh Build/distribution.XXXXXX` with the actual folder name. Test a fresh install on another Mac. Only the signed, notarized image and its final checksum belong in a public release.

## GitHub gate

Confirm the destination, visibility and precise commit before authorizing any push. Start from the public main branch, preserve its history and never import a private development history. Do not force push. Review checks and protect the main branch as appropriate. Keep release tags and publication manual. Do not upload an ad-hoc test build.

Suggested repository description: “Host a local quiz on your Mac. Play in teams from any phone on the same Wi-Fi.” Suggested topics: macos, swift, appkit, webkit, quiz, party-game, local-multiplayer.

## Release notes for v1.8.0

Quizmas brings the quiz to the shared screen. Host on macOS, join from up to four team devices and use a spare phone as a remote. Try the included German puzzle round or import a custom quiz. Choose between a snowy village and fireworks over a mountain lake. No account is needed to play.

The interface is German. The app targets macOS 13.5 and newer on Apple Silicon and Intel. Use a trusted private network. See the [quick start](Getting-Started.md) or [deutsche Anleitung](Kurzstart.md).
