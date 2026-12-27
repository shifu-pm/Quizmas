# Quizmas

[Deutsch](README.de.md) · [Quick start](Documentation/Getting-Started.md) · [Quiz format](Documentation/Creating-Quizzes.md) · [Contribute](CONTRIBUTING.md)

**One shared screen, up to four teams, no player accounts.** Host a quiz on your Mac and let each team answer from a phone. The question stays on the big screen. Everyone looks up for the reveal, not down at a second copy of the question.

[Download Quizmas 1.8.0 for Mac](https://github.com/shifu-pm/Quizmas/releases/download/v1.8.0/Quizmas.dmg) · [Release notes and checksum](https://github.com/shifu-pm/Quizmas/releases/tag/v1.8.0)

![Quizmas Christmas home screen with the included demo](Documentation/Screenshots/christmas.png)

## Play together

- **Mac:** Pick a pack, open the lobby and press Space to advance. The host can play or leave all four seats to the teams.
- **Phones and tablets:** Scan the lobby code on the same trusted Wi-Fi. Pick a portrait and submit one answer per team. No app installation.
- **TV or projector:** Open a separate presentation window with ⌘B. An extended display works best.
- **Optional remote:** Pair a different phone from the Quizmas menu. It controls the round without using a team seat or showing the answers.

<table>
<tr><td width="78%"><img alt="New Year's Eve home screen" src="Documentation/Screenshots/midnight.png"></td><td><img alt="Paired remote during the countdown" src="Documentation/Screenshots/remote.png"></td></tr>
</table>

## Install on a Mac

Download **Quizmas.dmg** from the release, open it and drag Quizmas to Applications. The disk image is Developer ID signed and Apple notarized. Download SHA256SUMS beside it to verify the file with `shasum -a 256 -c SHA256SUMS` in the download folder.

The interface and included 20-question puzzle round are in German. The host targets macOS 13.5 or later and includes both Apple Silicon and Intel binaries.

## Build from source

On a Mac with full Xcode installed, run from the repository root:

```sh
bash Scripts/build.sh release
open Build/Release/Quizmas.app
```

The local build is ad-hoc signed, not notarized. Use a trusted network; this is not an internet-facing quiz service. The app runs without Node.js or a cloud account. Only run one host at a time.

## Make it yours

Import a ZIP or a `.quizmas` file from **Ablage → Fragesatz importieren …**. The template under **Fragesatz generieren …** only copies a customizable research brief to your clipboard. It does not send data or create questions on a server.

Read the [pack specification](Documentation/Creating-Quizzes.md), [architecture notes](Documentation/Architecture.md) and [security guidance](SECURITY.md). For development and test instructions see [CONTRIBUTING](CONTRIBUTING.md).

## License

The original software is [MIT licensed](LICENSE). The bundled fonts and visual assets are treated separately. Review [license scope and notices](THIRD_PARTY_NOTICES.md) before redistributing a build or reusing artwork.

Created with AI assistance from [Perplexity Computer](https://www.perplexity.ai/). See the [artwork credits](THIRD_PARTY_NOTICES.md#project-artwork-and-identity) for details.
