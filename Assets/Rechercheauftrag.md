# Quizmas: Rechercheauftrag für {{total}} neue Fragen

Erstelle einen vollständigen, deutschsprachigen und faktengeprüften Fragenkatalog für einen gemeinsamen Quizabend. Übernimm die Recherche und die redaktionelle Auswahl. Die lokale App importiert das fertige ZIP direkt. Bitte programmiere keine App und ändere keine vorhandenen Projektdateien.

**Ich spiele selbst mit.** Zeige im Chat weder Fragen noch Lösungen, Antwortoptionen, Bilder, Quellentitel oder konkrete Beispiele aus dem Katalog. Stelle das Ergebnis als Dateien bereit. Berichte im Chat nur über Vollständigkeit, Verteilung und Qualitätsprüfung. Auch Zwischenmeldungen und Dateinamen sollen nichts verraten.

## Für wen und mit welchem Anspruch?

Wir spielen mit bis zu vier Teams (Zielgruppe: {{audience}}). Wir wollen gemeinsam diskutieren und kombinieren. Es soll keine Prüfung für einzelne Spezialisten werden. Falls ich zusätzlich einen Titel, ein Thema oder eine Zielgruppe angebe, berücksichtige diese Vorgaben, ohne das technische Format zu verändern.

- **Anspruch:** {{difficulty}} Die Schwierigkeit dient nur deiner Auswahl, nicht der Punktevergabe.
- **Spielspaß:** Gute Fragen lassen zwei plausible Ideen gegeneinander antreten. Man soll mit Teilwissen, Ausschlussverfahren und einer guten Diskussion weiterkommen. Vermeide auswendig zu lernende Detailzahlen, reine Wortfallen und zufälliges Nischenwissen.
- **Stil:** Natürliches, präzises Deutsch, gut vorlesbar und auf einem Beamer schnell erfassbar. Möglichst eine kurze Frage mit höchstens 25 Wörtern. Keine Vorrede, keine Witze auf Kosten von Personen, keine Erklärtexte nach der Auflösung.
- **Anlass:** Weihnachten ist der Rahmen, kein Pflichtthema. Keine Familieninterna und kein Schwerpunkt auf Jugendtrends oder dem Wissen nur einer Generation.

## Dramaturgie und Formate

{{order}}

| Anzahl | Format | Anforderung |
|---:|---|---|
{{formats}}

Zähle jedes Format genau einmal pro Frage. Keine offenen Wissensfragen. Halte Antwortoptionen kurz, möglichst unter 35 Zeichen.

## Themenmix

{{topics}}

Wechsle Themen und Formate ab. Beginne mit einer Frage, bei der sofort eine gute Diskussion entstehen kann. Vermeide, dass eine Frage die Lösung einer anderen verrät. Setze vor der Halbzeit und zum Ende der Hauptrunde besonders gute Fragen.

{{final}}

## Recherche und Bildmaterial

Öffne und prüfe für jede Frage mindestens eine belastbare Quelle, die die konkrete Lösung direkt stützt. Bevorzuge amtliche Statistiken, wissenschaftliche Einrichtungen, Museen, Fachgesellschaften und Originalveröffentlichungen. Prüfe überraschende, potenziell strittige oder zeitabhängige Angaben zusätzlich anhand einer zweiten unabhängigen Quelle. Bei Widersprüchen ersetze die Frage. Nutze keine ungeprüften Suchtreffer, KI-Zusammenfassungen oder Quizportale als Beleg.

Prüfe bei Auswahlfragen auch, dass unter der genauen Formulierung keine weitere Option stimmt. Belege die Korrektur falscher Wahr-oder-falsch-Aussagen und alle vier Positionen jeder Reihenfolge. Verwende bei veränderlichen Fakten einen festen, nachprüfbaren Stichtag spätestens am Tag der Recherche.

{{pictures}}

## Abgabe

Erstelle ein spielfertiges ZIP mit eindeutigem, spoilerfreiem Namen, etwa `Familienquiz-JJJJ-MM-TT.zip`. Packe alle folgenden Dateien direkt ins ZIP, ohne weitere ZIPs. Maximal 96 MB pro ZIP, 16 MB je Bild und 128 MB für alle entpackten Bilder zusammen. Keine externen Abhängigkeiten. Falls du kein vollständiges ZIP erstellen kannst, kennzeichne die Lieferung klar als nicht spielbereit.

1. **Fragenkatalog.json:** Eine UTF-8-Datei mit einer Liste von genau {{total}} Objekten in Spielreihenfolge. Verwende durchgängig die Felder `id` (01 bis {{total}} als Text), `thema`, `format`, `frage`, `optionen`, `loesung`, `einheit` und `bild`. {{schema}} Verwende leere Listen für ungenutzte Optionen und null für ungenutzte Einheiten oder Bilder. Bildpfade sind relativ zur Fragenkatalog.json, z. B. bilder/07.jpg. Keine externen Bildadressen im JSON.
2. **Quellen.md:** Nach Fragen-ID geordnet, mit vollständigen, direkt aufrufbaren URLs, Herausgeber, relevanter Fundstelle oder Tabellenzeile und nötigenfalls knapper Herleitung des Zielwerts. Ergänze bei verwendeten Bildern die Bildnachweise. Dieses Dokument ist ausschließlich für die Kontrolle, nicht für die Anzeige während des Spiels.
{{folder}}
{{reportNumber}}. **Pruefbericht.md:** Spoilerfreie Übersicht über Anzahl, Format- und Themenverteilung, Quellenabdeckung, Bildvollständigkeit und etwaige offene Punkte. Keine konkreten Fragen oder Lösungen.
{{infoNumber}}. **Quizinfo.json (optional):** Für das Dropdown der Spielleitung einen kurzen, spoilerfreien Anzeigenamen als UTF-8-JSON angeben, z. B. `{"name":"Familienquiz 5"}`. Ohne diese Datei verwendet die App den ZIP-Namen.

Öffne zur Endkontrolle das fertige ZIP. Genau ein Katalog, keine offenen Fragen, genau die vorgegebene Formatverteilung und alle benötigten Dateien lokal vorhanden und lesbar. Prüfe die JSON-Datei vor der Abgabe auf gültige Syntax, eindeutige IDs, korrekte Anzahl je Format, passende Antworttypen und vollständige Bildverweise. Prüfe abschließend alle {{total}} Fragen redaktionell auf Mehrdeutigkeit, unbeabsichtigte Hinweise und Dopplungen. Wenn du eine Prüfung nicht durchführen konntest, benenne genau diese Einschränkung, ohne im Chat Inhalte zu verraten.
