# Quiz packs · Eigene Fragesätze

## Ohne Programmierung

1. Öffne **Ablage → Fragesatz generieren …**. Wähle Umfang, Zielgruppe, Schwierigkeit, Bilder und Finale. Eigene Anmerkungen haben bei Konflikten Vorrang vor den Grundeinstellungen.
2. Kopiere den Auftrag und verwende ihn mit einem Recherchewerkzeug deiner Wahl. Quizmas verschickt selbst keine Daten. Verwende keine persönlichen Inhalte ohne Zustimmung.
3. Lass das Paket und seine Bildrechte prüfen. Importiere die fertige Datei über **Ablage → Fragesatz importieren …** oder ziehe sie auf den Startbildschirm. Eine Datei mit der Endung `.quizmas` enthält ebenfalls ein ZIP.

## Pack layout

The ZIP contains exactly one UTF-8 `Fragenkatalog.json` array in play order. Put an optional `Quizinfo.json` with a short `name` string alongside it. Local image paths are relative to the catalog and case sensitive. Use neutral IDs as filenames. A single containing directory is supported. Do not use absolute paths, external resources or nested archives.

The bundled demo is stored unpacked under `Quizzes/Demo/`. Its catalog contains answers. To generate a playable ZIP without opening the catalog, run this once from the repository root:

```sh
mkdir -p Build
bash Scripts/demo.sh "$PWD/Build/Demo.zip"
```

The script refuses to replace an existing pack. To author a different quiz, work in a separate directory outside this repository. Zip only the intended catalog, metadata, illustrations and optional source records. Do not include a library backup.

## Schema

Each entry needs a unique `id`, nonempty `thema` and `frage` strings, a `format` and a `loesung`. Use stable string IDs. There must be 2 to 500 entries. Estimates form one uninterrupted block at the end, if included. Halftime follows the first half rounded down.

| format | optionen | loesung | Other fields |
| --- | --- | --- | --- |
| auswahl | 4 unique strings | One exact option string | |
| bild | 4 unique strings | One exact option string | bild: local path |
| flagge | 4 unique strings | One exact option string | bild: local path |
| wahr_falsch | 2 distinct strings | One exact option string | Use Wahr and Falsch |
| reihenfolge | 4 distinct strings | Array containing all four in correct order | State the ordering direction |
| schaetzung | Omit | Finite JSON number, not a formatted string | einheit: nonempty string |

The importer accepts PNG, JPEG, WebP and a restricted SVG subset. Prefer a raster image if the app rejects an SVG. Limits: 96 MiB ZIP, 1,200 entries, 144 MiB unpacked, 4 MiB catalog, 64 KiB metadata, 16 MiB per image and 128 MiB for the referenced images together. Raster images may be at most 16,000 pixels on either axis and 50 megapixels in total per image.

Check facts, dates and permissions separately. Technical validation is not a fact check. For research-based quizzes, keep URLs and attribution by question ID in a separate source record. The included puzzle pack uses original, self-contained tasks and two locally drawn diagrams. User imports are not licensed by this project.
