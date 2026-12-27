# Quizmas

[English](README.md) · [Kurzstart](Documentation/Kurzstart.md) · [Fragesätze](Documentation/Creating-Quizzes.md) · [Mitmachen](CONTRIBUTING.md)

**Ein gemeinsamer Bildschirm, bis zu vier Teams.** Der Mac zeigt die Fragen. Auf dem Handy gibt jedes Team seine Antwort ab. Wenn die Auflösung startet, schauen alle auf dieselbe Leinwand.

[Quizmas 1.8.0 für Mac laden](https://github.com/shifu-pm/Quizmas/releases/download/v1.8.0/Quizmas.dmg) · [Versionshinweise und Prüfsumme](https://github.com/shifu-pm/Quizmas/releases/tag/v1.8.0)

![Quizmas in der Silvesterszenerie](Documentation/Screenshots/midnight.png)

## So spielt ihr

- **Mac:** Fragesatz wählen, Lobby öffnen und mit der Leertaste weiterschalten. Die Spielleitung kann selbst mitmachen oder alle vier Plätze freilassen.
- **Handys und Tablets:** Im selben vertrauenswürdigen WLAN den Lobby-Code scannen, Figur auswählen und im Browser spielen. Ein Gerät pro Team, kein Konto.
- **Fernseher oder Beamer:** Mit ⌘B ein eigenes Fenster für die Präsentation öffnen. Dafür eignet sich ein erweiterter Bildschirm.
- **Fernbedienung:** Über das Quizmas-Menü ein weiteres Handy koppeln. Es belegt keinen Teamplatz und zeigt weder Fragen noch Lösungen.

<table>
<tr><td width="78%"><img alt="Startbildschirm im Weihnachtsdesign" src="Documentation/Screenshots/christmas.png"></td><td><img alt="Gekoppelte Fernbedienung mit Countdown" src="Documentation/Screenshots/remote.png"></td></tr>
</table>

## Auf dem Mac installieren

Lade **Quizmas.dmg** aus dem Release, öffne die Datei und ziehe Quizmas in den Ordner „Programme“. Das Paket ist mit einer Developer ID signiert und von Apple notarisiert. Zur optionalen Prüfung lade SHA256SUMS in denselben Ordner und führe dort `shasum -a 256 -c SHA256SUMS` aus.

Die Oberfläche und die enthaltene Knobelrunde mit 20 Fragen sind auf Deutsch. Die App ist für macOS ab 13.5 ausgelegt und enthält Versionen für Apple Silicon und Intel.

## Aus dem Quellcode starten

Auf einem Mac mit vollständigem Xcode im Projektordner ausführen:

```sh
bash Scripts/build.sh release
open Build/Release/Quizmas.app
```

Die lokale Ausgabe ist ad hoc signiert und nicht notarisiert. Im Spiel benötigt ihr weder Node.js noch Internet. Startet nur eine Spielleitung gleichzeitig und nutzt kein öffentliches WLAN.

## Eigene Fragen

Über **Ablage → Fragesatz importieren …** lassen sich ZIP- und Quizmas-Dateien einlesen. **Fragesatz generieren …** kopiert einen anpassbaren Rechercheauftrag. Die App versendet nichts. Über **Szenerie** wechselt ihr zwischen Weihnachten und Silvester.

Weitere Hinweise: [Kurzstart](Documentation/Kurzstart.md), [Dateiformat](Documentation/Creating-Quizzes.md), [Technik](Documentation/Architecture.md), [Sicherheit](SECURITY.md) und [Mitarbeit](CONTRIBUTING.md).

## Lizenz

Der ursprüngliche Programmcode steht unter der [MIT-Lizenz](LICENSE). Für Schriften und visuelle Inhalte gelten gesonderte Hinweise. Vor einer Weitergabe bitte den [Lizenzumfang](THIRD_PARTY_NOTICES.md) prüfen.

Entstanden mit KI-Unterstützung durch [Perplexity Computer](https://www.perplexity.ai/). Die [Bildnachweise](THIRD_PARTY_NOTICES.md#project-artwork-and-identity) beschreiben die Herkunft der Illustrationen.
