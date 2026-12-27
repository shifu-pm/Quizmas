# Architecture

Quizmas is a native macOS host with two local WebKit views and a shared browser interface. There is no Node server at runtime.

```text
AppKit menus / host view        Presentation window
             |                         |
             +----------+--------------+
                        |
             Network.framework host
                 |              |
       JavaScriptCore game    Filtered views
                 |              |          |
          Local pack store    Teams    Paired remote
```

## Boundaries

- **Sources/main.swift, Host.swift and Settings.swift:** window lifecycle, display selection, import and export, optional remote pairing, and the native scene selector.
- **Sources/Server.swift:** serves bundled resources, keeps the host and display on loopback, and routes role-specific WebSocket messages. The normal HTTP port is 2415. WebSockets use a dynamically assigned port.
- **Sources/Remote.swift:** produces a minimal control state rather than mirroring the host. A one-time invitation expires after 120 seconds. A separate approval on the Mac is required. Pairing data is not a team identity.
- **Sources/Store.swift and Backup.swift:** read ZIP entries with the system archive library, validate the catalog and images, and maintain independent saves by content. Single-pack exports do not include game state.
- **Engine/spiel.mjs:** applies rules, validates transitions, scores answers and produces filtered views. The build removes the Node-only import and exports before concatenating the JavaScriptCore bridge. The Node tests use the same module directly.
- **Web/:** the presentation, player views, remote and scene renderers. Identity stays stable across scene changes. Timed reveals use shared timestamps. Keep client and remote unlock timing in sync.

## Development boundaries

Test builds have a separate identifier and require a temporary storage root. The test host listens on loopback port 2489. Run native and WebKit checks sequentially. Only the dedicated test process reads test commands over stdin.

The two drawing tools in Scripts/Art use an optional local Playwright installation. Run them from the repository root. They write previews under Build, not into the live artwork. They are not needed for a normal build. The original Christmas background and four base portraits are inputs rather than reproducible outputs of those tools.
