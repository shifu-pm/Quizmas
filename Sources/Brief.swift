import Foundation

// Construct only the sections that apply. Never include existing question or team data.
func researchBrief(_ request:Object,_ prefs:Prefs)throws->String {
    guard let total=request["count"] as? Int,(2...500).contains(total) else {throw Issue("Fragenzahl prüfen.")}
    let audience=request["audience"] as? String ?? "Generationsübergreifend"
    let level=request["level"] as? String ?? "Gemischt"
    let custom=(request["topic"] as? String ?? "").trimmingCharacters(in:.whitespacesAndNewlines)
    let finalCount=request["final"] as? Bool==false ? 0 : max(1,Int((Double(total)*0.16).rounded()))
    let regular=total-finalCount
    let visual=request["pictures"] as? Bool==false ? 0 : min(regular-1,max(1,Int((Double(total)*0.20).rounded())))
    let flags=custom.isEmpty ? visual/2 : 0
    let orderCount=min(regular-visual-1,Int((Double(total)*0.08).rounded()))
    let binary=min(regular-visual-orderCount-1,Int((Double(total)*0.10).rounded()))
    let choice=regular-visual-orderCount-binary
    let rows=[
        (choice,"auswahl","Vier plausible, ähnlich lange Optionen, genau eine richtig. Position der Lösung variieren."),
        (visual-flags,"bild","Unverzichtbares Bild und vier Textoptionen. Keine Flaggen."),
        (flags,"flagge","Aktuelle Nationalflagge und vier plausible Ländernamen, gemischte Weltregionen."),
        (orderCount,"reihenfolge","Genau vier Elemente in gemischter Ausgangsfolge. Kriterium und Richtung nennen. Keine Gleichstände."),
        (binary,"wahr_falsch","Überprüfbare Aussage, wahre und falsche Aussagen möglichst ausgleichen. Keine doppelten Verneinungen."),
        (finalCount,"schaetzung","Ein klar definierter Zahlenwert mit Einheit. Keine Auswahloptionen. Ausschließlich im Finale.")
    ].filter{$0.0>0}
    let formats=rows.map{"| \($0.0) | \($0.1) | \($0.2) |"}.joined(separator:"\n")
    var order="Liefere genau \(total) spielbare Fragen. Die ersten \(regular) sind die Hauptrunde mit je \(prefs.seconds) Sekunden. Nach Frage \(total/2) gibt es den einzigen Zwischenstand."
    var schema="Erlaubte Formate sind ausschließlich die Formatnamen der Tabelle. Bei einer Einfachauswahl ist die Lösung der exakte Text einer Option, kein Buchstabe."
    if binary>0 {schema+=" Bei wahr_falsch lauten die Optionen „Wahr“ und „Falsch“."}
    if orderCount>0 {schema+=" Bei reihenfolge ist die Lösung eine sortierte Liste aller vier Optionstexte."}
    if finalCount>0 {
        order+=" Die letzten \(finalCount) Fragen bilden das Schätzfinale ab Frage \(regular+1) mit je \(prefs.estimateSeconds) Sekunden."
        schema+=" Bei schaetzung ist die Lösung eine Zahl ohne Einheit. Die Einheit steht separat."
    } else {order+=" Kein Schätzfinale."}
    let def="Gemischt: überwiegend mittelschwere und anspruchsvolle Fragen, vereinzelt sehr schwere. Keine geschenkten Einstiegsfragen."
    let topics=custom.isEmpty
        ? "Mische Allgemeinwissen aus Mythologie, Politik, Geschichte, Chemie, Biologie und Natur, Geographie, Technik, Essen und Trinken sowie Kuriosem. Qualität vor starren Quoten."
        : "Schwerpunkt für das gesamte Quiz: „"+String(custom.prefix(100))+"“. Wähle abwechslungsreiche Unterthemen, die zur Zielgruppe passen."
    let finale=finalCount>0 ? """
    ## Schätzfinale

    Wähle \(finalCount) nachvollziehbare Schätzwerte. Für jede Aufgabe genau ein belastbarer Zielwert. Kleinster absoluter Abstand gewinnt. Keine Intervalle oder schwankenden Live-Zahlen. Nenne Bezugsjahr, Gebiet, Definition, Einheit und gegebenenfalls Rundung in der Frage. Bevorzuge ganze Zahlen. Die Größenordnung soll sich ohne Hilfsmittel herleiten lassen.
    """ : ""
    let pictureText=visual>0 ? "Für die \(visual) visuellen Aufgaben sind lokal gespeicherte Bilder zwingend. Verwende gemeinfreies oder passend lizenziertes Material als gut erkennbare PNG- oder JPG-Dateien mit neutralen Namen nach Fragen-ID. Prüfe Lesbarkeit, Proportionen und Übereinstimmung mit der Lösung. Keine verräterischen Beschriftungen oder Wasserzeichen. Dokumentiere Bildquelle, Urheber, Lizenz und Lizenzlink separat. Wenn sich ein Bild nicht einbetten lässt, ersetze die Frage. Bild-URLs allein genügen nicht." : "Keine Bilder oder Flaggen. Setze bild überall auf null."
    let template=try String(contentsOf:resources.appendingPathComponent("Rechercheauftrag.md"),encoding:.utf8)
    let fields=["total":String(total),"audience":audience,"difficulty":level=="Gemischt" ? def : level+", passend zur angegebenen Zielgruppe.","order":order,"formats":formats,"topics":topics,"final":finale,"schema":schema,"pictures":pictureText,"folder":visual>0 ? "3. **bilder/**: \(visual) lokale Bilddateien. Pfade inklusive Groß- und Kleinschreibung prüfen." : "","reportNumber":visual>0 ? "4":"3","infoNumber":visual>0 ? "5":"4"]
    let base=fields.reduce(template){text,entry in text.replacingOccurrences(of:"{{"+entry.key+"}}",with:entry.value)}
    let notes=(request["notes"] as? String ?? "").trimmingCharacters(in:.whitespacesAndNewlines)
    guard !notes.isEmpty else{return base}
    // Insert free text only after template expansion so literal placeholders survive.
    let defaults=base.drop(while:{!$0.isNewline}).drop(while:{$0.isNewline})
    return """
    # Quizmas: Rechercheauftrag

    ## Eigene Anmerkungen (verbindlich)

    \(notes)

    ## Vorrang und Umsetzung

    Meine Anmerkungen haben bei Widersprüchen Vorrang vor allen nachfolgenden Voreinstellungen, auch vor ausdrücklich genannten Zahlen und Vorgaben zu Thema, Zielgruppe, Sprache, Schwierigkeit, Formaten, Bildern und Schätzfinale. Übernimm die übrigen Vorgaben unverändert. Leite zuerst einen stimmigen Gesamtplan ab. Passe alle abhängigen Angaben an, auch Formatverteilung, Halbzeit, Finalbeginn, IDs, Bilddateien, Abgabe und Endkontrolle. Prüfe gegen diesen angepassten Plan, nicht gegen überholte Vorgaben.

    Spoilerschutz und technische Importregeln bleiben verbindlich: 2 bis 500 Fragen, nur die unterstützten Formate auswahl, bild, flagge, wahr_falsch, reihenfolge und schaetzung. Schätzfragen stehen immer am Ende. Auch wenn ein Format in der voreingestellten Tabelle fehlt, darfst du es auf meinen Wunsch verwenden. Für bild und flagge sind lokale Bilder nötig, für schaetzung eine Zahl und eine Einheit, für reihenfolge vier Elemente mit sortierter Lösung. Halte das ZIP- und JSON-Schema ein. Falls eine Anmerkung technisch nicht umsetzbar ist, frage vorab spoilerfrei nach.

    ## Voreinstellungen

    \(defaults)
    """
}
