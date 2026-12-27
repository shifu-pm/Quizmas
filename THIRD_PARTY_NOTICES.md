# License scope

The root MIT license covers the original Quizmas software, scripts, documentation and the original demo puzzle pack (including its two diagrams). It does not relicense third-party work, user imports or separately supplied visual art.

## Fonts

The three embedded web fonts are distributed under the SIL Open Font License 1.1. Preserve the complete notices in Assets/Lizenzen when distributing the fonts. The app bundles these in Contents/Resources/Lizenzen.

| File in Web/art | Family | Included notice |
| --- | --- | --- |
| sans.woff2 | DM Sans | [DM Sans](Assets/Lizenzen/dm-sans.txt) |
| script.woff2 | Pinyon Script | [Pinyon Script](Assets/Lizenzen/pinyon-script.txt) |
| serif.woff2 | Cormorant Garamond | [Cormorant](Assets/Lizenzen/cormorant-garamond.txt) |

## Project artwork and identity

Quizmas was developed with AI assistance from [Perplexity Computer](https://www.perplexity.ai/). The artwork is not included in the MIT license for the code.

- **Christmas:** The village backdrop and the four original portraits (IDs 0–3) were AI-generated for this project with Perplexity. The remaining Christmas portraits were drawn with [the illustration script](Scripts/Art/illustrate.mjs), which reuses details from the base portraits.
- **New Year's Eve:** The [lake scene](Scripts/Art/midnight.mjs) and [gala portraits](Scripts/Art/gala.js) are drawn programmatically. The app renders the fireworks in [Web/fireworks.js](Web/fireworks.js).
- **Icon and previews:** The icon is drawn by [Assets/Icon.swift](Assets/Icon.swift). The screenshots show the demo in isolated WebKit sessions, not real game data.

For AI-generated images see [Perplexity’s image usage guidance](https://www.perplexity.ai/help-center/en/articles/10354781-generating-images-with-perplexity). No right to commercial use or separate redistribution of the images is granted here. Replace the relevant assets or obtain the necessary permissions before redistributing them.

The same separation applies to the rendered app icon and screenshots. The drawing scripts themselves are MIT licensed. The project name and icon do not imply endorsement of third-party releases.

## Development tools

Tests can use an independently installed Playwright and its WebKit build. Neither the test runtime nor browser binaries are shipped in Quizmas. The application links to macOS system frameworks and the system archive library.

## Release build

The signed 1.8.0 package uses the MIT notice “Copyright (c) 2026 shifu-pm and Quizmas contributors”. Retain that notice with copies of its software. The project documentation here adds provenance details without modifying the notarized package.
