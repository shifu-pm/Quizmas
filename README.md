![Quizmas for Mac with a team’s phone keypad and three winter portraits](Documentation/Screenshots/cover.jpg)

**[Download Quizmas 1.8.0 for Mac](https://github.com/shifu-pm/Quizmas/releases/download/v1.8.0/Quizmas.dmg)** · [12-second preview (MP4)](Documentation/Screenshots/Quizmas-Preview.mp4) · [Quick start](Documentation/Getting-Started.md) · [Deutsch](README.de.md)

**One shared screen, one phone per team.** Quizmas turns your Mac into a quiz host for up to four teams. Read the question together on the big screen, discuss it, then tap a number on your phone. Everyone looks up for the reveal.

The interface and the included 20-question puzzle round are in German. Play on your local Wi-Fi without player accounts or a phone app.

## Play together

- **Mac:** Pick a pack, open the lobby and press Space to advance. The host can play or leave all four seats to the teams.
- **Phones and tablets:** Scan the lobby code on the same trusted Wi-Fi. Pick a portrait and submit one answer per team. No app installation.
- **TV or projector:** Open a separate presentation window with ⌘B. An extended display works best.
- **Optional remote:** Pair a different phone from the Quizmas menu. It controls the round without using a team seat or showing the answers.

<p align="center">
  <img width="78%" src="Documentation/Screenshots/stage.gif" alt="Three fictional teams take the podium, from bronze to gold, in a sped-up demo">
  <img width="20%" src="Documentation/Screenshots/remote.png" alt="Optional host remote during a countdown">
</p>

<details>
<summary>Compare the Christmas and New Year’s Eve home screens</summary>

<p align="center">
  <img width="49%" src="Documentation/Screenshots/christmas.png" alt="Christmas: quiz selection above a snowy village">
  <img width="49%" src="Documentation/Screenshots/midnight.png" alt="New Year’s Eve: the same quiz above a mountain lake">
</p>

Switch scenes from the **Szenerie** menu on the Mac. The current round stays in place.

</details>

## Install on a Mac

Open **Quizmas.dmg** and drag Quizmas to Applications. The disk image is Developer ID signed and notarized by Apple. It supports macOS 13.5 or later on Apple Silicon and Intel.

To verify the download, save [SHA256SUMS from the release](https://github.com/shifu-pm/Quizmas/releases/tag/v1.8.0) next to the disk image and run `shasum -a 256 -c SHA256SUMS` in that folder.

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
