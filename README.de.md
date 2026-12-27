![Quizmas für Mac mit dem Tastenfeld eines Teams und drei Weihnachtsfiguren](Documentation/Screenshots/cover.jpg)

**[Quizmas 1.8.0 für Mac laden](https://github.com/shifu-pm/Quizmas/releases/download/v1.8.0/Quizmas.dmg)** · [12 Sekunden Vorschau (MP4)](Documentation/Screenshots/Quizmas-Preview.mp4) · [Kurzstart](Documentation/Kurzstart.md) · [English](README.md)

**Ein gemeinsamer Bildschirm, ein Handy pro Team.** Mit Quizmas moderierst du am Mac eine Runde für bis zu vier Teams. Ihr lest die Frage auf der Leinwand, beratet euch und tippt die Nummer eurer Antwort auf dem Handy an. Zur Auflösung schauen alle wieder nach vorn.

Eine deutsche Knobelrunde mit 20 Fragen ist dabei. Ihr spielt im eigenen WLAN, ohne Konto und ohne eine App auf den Handys zu installieren.

## So spielt ihr

- **Mac:** Fragesatz wählen, Lobby öffnen und mit der Leertaste weiterschalten. Die Spielleitung kann selbst mitmachen oder alle vier Plätze freilassen.
- **Handys und Tablets:** Im selben vertrauenswürdigen WLAN den Lobby-Code scannen, Figur auswählen und im Browser spielen. Ein Gerät pro Team, kein Konto.
- **Fernseher oder Beamer:** Mit ⌘B ein eigenes Fenster für die Präsentation öffnen. Dafür eignet sich ein erweiterter Bildschirm.
- **Fernbedienung:** Über das Quizmas-Menü ein weiteres Handy koppeln. Es belegt keinen Teamplatz und zeigt weder Fragen noch Lösungen.

<p align="center">
  <img width="78%" src="Documentation/Screenshots/stage.gif" alt="Siegerehrung von Bronze bis Gold mit drei erfundenen Teams im Zeitraffer">
  <img width="20%" src="Documentation/Screenshots/remote.png" alt="Optionale Fernbedienung der Spielleitung während des Countdowns">
</p>

<details>
<summary>Weihnachten und Silvester im Vergleich</summary>

<p align="center">
  <img width="49%" src="Documentation/Screenshots/christmas.png" alt="Weihnachten: Quiz-Auswahl vor dem verschneiten Dorf">
  <img width="49%" src="Documentation/Screenshots/midnight.png" alt="Silvester: dieselbe Quiz-Auswahl vor dem Bergsee">
</p>

Über das Menü **Szenerie** am Mac könnt ihr das Motiv auch während einer Runde wechseln. Der Spielstand bleibt erhalten.

</details>

## Auf dem Mac installieren

Öffne **Quizmas.dmg** und ziehe Quizmas in den Ordner „Programme“. Das Paket ist mit einer Developer ID signiert und von Apple notarisiert. Es unterstützt Apple Silicon und Intel ab macOS 13.5.

Wenn du den Download prüfen möchtest, lade [SHA256SUMS aus dem Release](https://github.com/shifu-pm/Quizmas/releases/tag/v1.8.0) in denselben Ordner und führe dort `shasum -a 256 -c SHA256SUMS` aus.

## Aus dem Quellcode starten

Auf einem Mac mit vollständigem Xcode im Projektordner ausführen:

```sh
bash Scripts/build.sh release
open Build/Release/Quizmas.app
```

Die lokale Ausgabe ist ad hoc signiert und nicht notarisiert. Im Spiel benötigt ihr weder Node.js noch Internet. Startet nur eine Spielleitung gleichzeitig und nutzt kein öffentliches WLAN.

## Eigene Fragen

Über **Ablage → Fragesatz importieren …** lassen sich ZIP- und Quizmas-Dateien einlesen. **Fragesatz generieren …** kopiert einen anpassbaren Rechercheauftrag. Die App versendet nichts.

Weitere Hinweise: [Kurzstart](Documentation/Kurzstart.md), [Dateiformat](Documentation/Creating-Quizzes.md), [Technik](Documentation/Architecture.md), [Sicherheit](SECURITY.md) und [Mitarbeit](CONTRIBUTING.md).

## Lizenz

Der ursprüngliche Programmcode steht unter der [MIT-Lizenz](LICENSE). Für Schriften und visuelle Inhalte gelten gesonderte Hinweise. Vor einer Weitergabe bitte den [Lizenzumfang](THIRD_PARTY_NOTICES.md) prüfen.

Entstanden mit KI-Unterstützung durch [Perplexity Computer](https://www.perplexity.ai/). Die [Bildnachweise](THIRD_PARTY_NOTICES.md#project-artwork-and-identity) beschreiben die Herkunft der Illustrationen.
