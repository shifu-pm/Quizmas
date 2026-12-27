# Contributing to Quizmas

German and English are both welcome. Prefer focused contributions that make a shared-screen round easier to host or play. Explain the player-facing problem before proposing a large change.

## Local setup

Use a Mac with the full Xcode toolchain, its macOS SDK and Node.js 22 or newer for tests. Select a different Xcode for the current shell with `DEVELOPER_DIR` if necessary. No package manager or external library is required for compiling the app.

```sh
node --test Tests/*.test.mjs
bash Scripts/build.sh test
bash Tests/native.sh
```

The test build is isolated. Never point tests at an existing game or a normal library. For an optional full browser round, install the development dependency in package.json and the matching WebKit browser. These installation commands use the network; the round itself stays on loopback.

```sh
npm install --no-package-lock --ignore-scripts
npx --no-install playwright install webkit
node Tests/mac-round.mjs --fast
```

Use `QUIZMAS_PREVIEW=1` for the browser test only to capture the two start screens and the paired remote in Build. Review every image before sharing. Do not capture a QR code, local address, question, answer or player name.

## Before submitting

1. Stage only intended files. Run `bash Scripts/verify.sh` from the root. Add `--webkit` with Playwright installed. The file check inspects the Git index; builds use the working tree. Test a clean checkout before distribution.
2. Keep the projected view legible at 1920 × 1080. Check compact phones and tablet landscape if changing layout. Respect reduced motion.
3. Verify rejoining, pause, repeat and score timing when touching game flow. Never expose private answers, early solutions, tokens or another player's streak.
4. For a new asset, document provenance and redistribution permission. Do not commit imported packs, backups, credentials, generated installers, personal addresses or development logs.
5. Describe what ran and what was simulated in your pull request. Contributions to the software are submitted under the project MIT license. Do not assume permission to relicense third-party material.

See [architecture](Documentation/Architecture.md), [security](SECURITY.md) and [release checks](Documentation/Release.md).
