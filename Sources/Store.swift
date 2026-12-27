import Foundation
import JavaScriptCore
import CryptoKit
import ImageIO

typealias Object = [String:Any]
let fm = FileManager.default
let resources = Bundle.main.resourceURL!
struct Issue: Error, LocalizedError {
    let message: String
    init(_ s:String) { message = s }
    var errorDescription: String? { message }
}
func require(_ valid:Bool, _ message:String = "Dieser Schritt ist gerade nicht möglich.") throws {
    if !valid { throw Issue(message) }
}
func json(_ object:Any) throws -> Data {
    try JSONSerialization.data(withJSONObject:object, options:[.sortedKeys,.fragmentsAllowed])
}
func decode(_ data:Data) throws -> Any { try JSONSerialization.jsonObject(with:data,options:[.fragmentsAllowed]) }
func digest(_ data:Data)->String { SHA256.hash(data:data).map{String(format:"%02x",$0)}.joined() }
func failure(_ e:Error) -> String { (e as? Issue)?.message ?? "Datei nicht lesbar oder nicht speicherbar." }
func now()->Double { Date().timeIntervalSince1970 * 1000 }

final class Engine {
    let context = JSContext()!
    init() throws {
        let id: @convention(block) () -> String = { UUID().uuidString }
        context.setObject(id, forKeyedSubscript:"randomUUID" as NSString)
        context.evaluateScript(try String(contentsOf:resources.appendingPathComponent("Engine.js"),encoding:.utf8))
        try require(context.exception == nil,"Spielmodul konnte nicht geladen werden.")
    }
    @discardableResult func run(_ action:String, _ payload:Any = [:] as Object) throws -> Any {
        let input = String(decoding:try json(payload),as:UTF8.self)
        guard let out=context.objectForKeyedSubscript("invoke")?.call(withArguments:[action,input])?.toString(),
              let obj=try decode(Data(out.utf8)) as? Object else {throw Issue("Spiellogik nicht verfügbar.")}
        if let error=obj["error"] as? String {throw Issue(error)}
        return obj["result"] ?? NSNull()
    }
}

let mb = 1024*1024
func safe(_ path:String) -> Bool {
    !path.contains("\\") && !path.contains(":") && !path.contains(where:{$0.isNewline}) &&
    !path.components(separatedBy:"/").contains(where:{["",".",".."].contains($0)})
}
func readZIP(_ data:Data) throws -> [String:Data] {
        let invalid = Issue("Die ZIP lässt sich nicht öffnen. Bitte prüfe, ob sie vollständig ist.")
    try require(data.count<=96*mb,"ZIP größer als 96 MB.")
    return try data.withUnsafeBytes { raw in
        guard let archive=archive_read_new() else {throw invalid}
        defer {archive_read_free(archive)}
        guard archive_read_support_format_zip(archive)==0, archive_read_open_memory(archive,raw.baseAddress,data.count)==0 else {throw invalid}
        var entry:OpaquePointer?,files=[String:Data](),total=0,num=0
        var buf=[UInt8](repeating:0,count:65536)
        while true {
            let rc=archive_read_next_header(archive,&entry)
            if rc==1 {break}
            guard rc==0, let item=entry,let c=archive_entry_pathname_utf8(item) ?? archive_entry_pathname(item),
                  var path=String(validatingUTF8:c) else {throw invalid}
            num += 1
            try require(num<=1200,"Zu viele ZIP-Einträge.")
            if path.hasPrefix("./"){path.removeFirst(2)}
            if path.hasPrefix("__MACOSX/") || path.split(separator:"/").last?.hasPrefix("._")==true {continue}
            let type=archive_entry_filetype(item)
            if type==0o040000 {continue}
            try require(type==0o100000 && safe(path) && files[path]==nil,"Ungültiger oder doppelter ZIP-Pfad.")
            let limit=path.hasSuffix("Fragenkatalog.json") ? 4*mb : (path.hasSuffix("Quizinfo.json") ? 65536 : 16*mb)
            try require(archive_entry_size(item)<=limit,"Datei im ZIP ist zu groß.")
            var value=Data()
            while true {
                let n=archive_read_data(archive,&buf,65536)
                if n==0 {break}
                guard n>0 else {throw invalid}
                total+=n
                try require(total<=144*mb && value.count+n<=limit,"Entpackte Dateien zu groß.")
                value.append(contentsOf:buf.prefix(n))
            }
            files[path]=value
        }
        return files
    }
}

struct Asset {let data:Data; let mime:String}
struct Pack {
    let id:String, name:String, questions:[Object], images:[Int:Asset]
    init(data:Data, fallback:String, engine:Engine) throws {
        let files=try readZIP(data)
        let keys=files.keys.filter{$0.split(separator:"/").last=="Fragenkatalog.json"}
        guard keys.count==1,let key=keys.first,let bytes=files[key] else {throw Issue("Das ZIP braucht genau eine Fragenkatalog.json.")}
        let root=String(key.dropLast("Fragenkatalog.json".count))
        guard let qs=try? decode(bytes) as? [Object],(2...500).contains(qs.count) else {throw Issue("Der Katalog muss eine Liste mit 2 bis 500 Fragen enthalten.")}
        var title=fallback
        if let meta=files[root+"Quizinfo.json"] {
            guard let info=try? decode(meta) as? Object,info["name"]==nil || info["name"] is String else {throw Issue("Quizinfo.json prüfen.")}
            if let s=info["name"] as? String,!s.trimmingCharacters(in:.whitespacesAndNewlines).isEmpty {title=s}
        }
        var pictures=[Int:Asset](), signature=[String](),size=0
        let open=qs.enumerated().compactMap{ index,q in q["format"] as? String=="offen" ? String(index+1) : nil }
        try require(open.isEmpty,"Offene Fragen werden nicht unterstützt: "+open.prefix(10).joined(separator:", ")+".")
        let content=try engine.run("check",qs)
        for (i,q) in qs.enumerated() {
            let problem="Bild bei Frage \(i+1) fehlt oder ist nicht lesbar."
            if q["bild"]==nil || q["bild"] is NSNull || q["bild"] as? String == "" {signature.append("");continue}
            guard var path=q["bild"] as? String else {throw Issue(problem)}
            if path.hasPrefix("./"){path.removeFirst(2)}
            guard safe(path),let image=files[root+path] else {throw Issue(problem)}
            size+=image.count
            try require(size<=128*mb,"Bilder zusammen größer als 128 MB.")
            let ext=(path as NSString).pathExtension.lowercased()
            if ext=="svg" {
                guard let text=String(data:image,encoding:.utf8),
                      text.contains("<svg"),text.contains("</svg>"),
                      text.range(of:#"(?i)<!|<\?|<(?!/?(?:svg|g|path|rect|circle|ellipse|line|polyline|polygon|defs|clipPath|title|desc|linearGradient|radialGradient|stop)\b)|\son\w+\s*=|(?:href|src)\s*=|@import|url\(\s*[^#]"#,options:.regularExpression)==nil
                else {throw Issue(problem+" Bitte als PNG einbetten.")}
                pictures[i]=Asset(data:image,mime:"image/svg+xml")
                signature.append(digest(image))
                continue
            }
            let types=["png":"image/png","jpg":"image/jpeg","jpeg":"image/jpeg","webp":"image/webp"]
            guard let mime=types[ext],let src=CGImageSourceCreateWithData(image as CFData,nil),
                  let attrs=CGImageSourceCopyPropertiesAtIndex(src,0,nil) as? [CFString:Any],
                  let width=attrs[kCGImagePropertyPixelWidth] as? Int,let height=attrs[kCGImagePropertyPixelHeight] as? Int,
                  (1...16000).contains(width),(1...16000).contains(height),width*height<=50000000,
                  CGImageSourceCreateImageAtIndex(src,0,nil) != nil else {throw Issue(problem+" Bitte PNG, JPG oder WebP verwenden.")}
            pictures[i]=Asset(data:image,mime:mime)
            signature.append(digest(image))
        }
        self.id=digest(try json([content,signature]))
        self.name=String(title.split(whereSeparator:{$0.isWhitespace}).joined(separator:" ").prefix(100))
        self.questions=qs;self.images=pictures
    }
}

struct Presentation:Codable {
    var snow=true,landscape=true,reduce=false
    var automatic=false,fullscreen=true,remember=true
    var display:String?
    var effects:Object {["snow":snow,"landscape":landscape,"reduce":reduce]}
}

enum Scenery:String,CaseIterable {
    case christmas, midnight
    var title:String {
        switch self {case .christmas:return "Weihnachten";case .midnight:return "Silvester"}
    }
}

struct Prefs: Codable {
    var sceneryID:String?
    var scenery:Scenery {Scenery(rawValue:sceneryID ?? "") ?? .christmas}
    var presentation:Presentation?
    var appearance:Presentation {presentation ?? Presentation()}
    var names=[String:String]()
    var ids=[String]()
    var selected=""
    var enabled=true
    var seconds=45
    var estimateSeconds=60
    var initialized=false
    var settings:Object {["enabled":enabled,"seconds":seconds,"estimateSeconds":estimateSeconds]}
}

final class Store {
    let root:URL,engine:Engine
    var prefs=Prefs(), turn=UUID().uuidString, items=[Object](), issues=[Object]()
    var active:Pack?, state=Object(),carry=0
    var removed:(id:String, url:URL, index:Int, wasSelected:Bool)?
    var home:Bool {active==nil}
    var selected:String {prefs.selected}
    func url(_ file:String)->URL {root.appendingPathComponent(file)}
    func packURL(_ id:String)->URL {url("Quizze/"+id+".zip")}
    func saveURL(_ id:String)->URL {url("Spielstände/"+id+".json")}
    init(_ dir:URL) throws {
        root=dir;engine=try Engine()
        for dir in ["Quizze","Spielstände","Archiv"] {
            try fm.createDirectory(at:url(dir),withIntermediateDirectories:true,attributes:[.posixPermissions:0o700])
        }
        if fm.fileExists(atPath:url("Bibliothek.json").path) {
            prefs=try JSONDecoder().decode(Prefs.self,from:Data(contentsOf:url("Bibliothek.json")))
            try require(prefs.ids.allSatisfy{$0.count==64 && $0.allSatisfy{$0.isHexDigit}} && (prefs.selected.isEmpty || prefs.ids.contains(prefs.selected)),"Bibliothek prüfen.")
        }
        if !prefs.initialized {
            prefs.initialized=true
            try add(resources.appendingPathComponent("Startquiz.zip"),title:"Quizmas · Knobelrunde")
        } else {try refresh()}
    }
    func persist() throws {
        try JSONEncoder().encode(prefs).write(to:url("Bibliothek.json"),options:.atomic)
    }
    func saved(_ id:String)throws->Object? {
        let path=saveURL(id)
        if !fm.fileExists(atPath:path.path){return nil}
        guard let old=try? decode(Data(contentsOf:path)) as? Object,old["teams"] is [Object],old["phase"] is String else { throw Issue("Spielstand nicht lesbar.") }
        return old
    }
    func read(_ id:String)throws->Pack {
        let p=try Pack(data:Data(contentsOf:packURL(id)),fallback:prefs.names[id] ?? "Quiz",engine:engine)
        try require(id==p.id,"Quizdatei hat sich geändert.")
        return p
    }
    func refresh()throws {
        try require(home)
        items=[];issues=[]
        for id in prefs.ids {
            do {
                let pack=try read(id), old=try saved(id)
                let busy=old != nil && (old?["phase"] as? String != "lobby" || (old?["teams"] as? [Object])?.isEmpty==false)
                let status=old?["phase"] as? String=="podium" ? "done" : (busy ? "paused" : "new")
                let title=prefs.names[id] ?? pack.name
                let n=pack.questions.count
                let paused=status=="paused", phase=old?["phase"] as? String ?? ""
                let index=min(n-1,max(-1,old?["index"] as? Int ?? -1))
                let finished=paused ? index+(phase=="question" ? 0 : 1) : 0
                let done=max(0,finished)
                let a=paused ? (old?["seconds"] as? Int ?? 45) : prefs.seconds
                let b=paused ? (old?["estimateSeconds"] as? Int ?? 60) : prefs.estimateSeconds
                let time=pack.questions.dropFirst(done).reduce(0.0){sum,q in
                    sum+Double(q["format"] as? String=="schaetzung" ? b : a)+25
                }
                let minutes=max(paused ? 1 : 2,Int((time/60).rounded()))
                var detail="\(n) Fragen · ca. \(minutes) Min."
                if paused {
                    let place=index<0 ? (phase=="rules" ? "Spielregeln" : "Lobby") : "Frage \(index+1) von \(n)"
                    detail=place+(done==n ? " · vor der Siegerehrung" : " · noch ca. \(minutes) Min.")
                } else if status=="done",let stamp=(old?["podiumAt"] ?? old?["savedAt"]) as? Double {
                    let date=DateFormatter();date.locale=Locale(identifier:"de_DE");date.dateFormat="dd.MM.yy"
                    detail="\(n) Fragen · zuletzt "+date.string(from:Date(timeIntervalSince1970:stamp/1000))
                }
                items.append(["id":id,"name":title,"status":status,"total":n,"detail":detail,
                              "progress":100.0*Double(done)/Double(n),
                              "estimates":pack.questions.filter{$0["format"] as? String=="schaetzung"}.count])
            } catch {issues.append(["filename":"Quiz \(issues.count+items.count+1)","reason":failure(error)])}
        }
        if !items.contains(where:{$0["id"] as? String==selected}) {prefs.selected=items.first?["id"] as? String ?? ""}
        turn=UUID().uuidString
        try persist()
    }
    func add(_ source:URL,title:String?=nil)throws {
        try require(home,"Bitte zuerst zum Startbildschirm wechseln.")
        let attrs=try source.resourceValues(forKeys:[.fileSizeKey,.isRegularFileKey])
        try require(["zip","quizmas"].contains(source.pathExtension.lowercased()) && attrs.isRegularFile==true && (attrs.fileSize ?? Int.max)<=96*mb,"Bitte eine ZIP- oder Quizmas-Datei bis 96 MB auswählen.")
        let bytes=try Data(contentsOf:source)
        let pack=try Pack(data:bytes,fallback:title ?? source.deletingPathExtension().lastPathComponent,engine:engine)
        if prefs.ids.contains(pack.id), (try? read(pack.id)) != nil {
            prefs.selected=pack.id;try refresh()
            throw Issue("Schon vorhanden. Das Quiz ist jetzt ausgewählt.")
        }
        var name=prefs.names[pack.id] ?? (pack.name.isEmpty ? "Quiz" : pack.name),n=2
        while prefs.ids.contains(where:{$0 != pack.id && prefs.names[$0]==name}) {name=pack.name+" (\(n))";n+=1}
        try bytes.write(to:packURL(pack.id),options:.atomic)
        if removed?.id==pack.id {removed=nil}
        prefs.names[pack.id]=name
        if !prefs.ids.contains(pack.id){prefs.ids.append(pack.id)}
        prefs.selected=pack.id
        try refresh()
    }
    func remove(_ old:String)throws {
        try require(home && prefs.ids.contains(old))
        let target=url("Archiv/\(old)-\(UUID().uuidString).zip")
        try fm.moveItem(at:packURL(old),to:target)
        removed=(old,target,prefs.ids.firstIndex(of:old) ?? 0,selected==old)
        prefs.ids.removeAll{$0==old}
        try refresh()
    }
    func undoRemove()throws {
        guard home,let entry=removed,!prefs.ids.contains(entry.id) else{throw Issue("Keine Entfernung zum Rückgängigmachen.")}
        try fm.moveItem(at:entry.url,to:packURL(entry.id))
        prefs.ids.insert(entry.id,at:min(entry.index,prefs.ids.count))
        if entry.wasSelected {prefs.selected=entry.id}
        removed=nil;try refresh()
    }
    func save()throws {
        guard let pack=active else {return}
        guard let out=try engine.run("save") as? Object else {throw Issue("Speichern fehlgeschlagen.")}
        state=out
        try json(out).write(to:saveURL(pack.id),options:.atomic)
    }
    func pause()throws {
        if !home {try engine.run("pause");try save()}
    }
    func expire()throws->Bool {
        guard !home,try engine.run("expire") as? Bool==true else{return false}
        try save();return true
    }
    func act(_ m:Object,key:String,online:[String])throws {
        guard let action=m["action"] as? String,let token=m["turn"] as? String else {throw Issue("Ungültige Aktion.")}
        try require(token==(home ? turn : state["turn"] as? String),"Die Runde ist schon weiter. Bitte prüfe die aktuelle Ansicht.")
        if !home {
            if ["reset","againTeams"].contains(action) {
                let take=action=="againTeams"
                try require(key=="host" && (!take || state["phase"] as? String=="podium"))
                try pause()
                prefs.enabled=state["enabled"] as? Bool ?? prefs.enabled
                carry=try engine.run("home",["carry":take]) as? Int ?? 0
                active=nil;state=[:];try refresh();return
            }
            try engine.run("act",["key":key,"message":m,"online":online])
            try save();return
        }
        try require(key=="host")
        switch action {
        case "bonus": prefs.enabled.toggle()
        case "clearTeams": try engine.run("clear");carry=0
        case "refresh": try refresh();return
        case "selectQuiz","lobby","resume":
            guard let id=m["id"] as? String,let item=items.first(where:{$0["id"] as? String==id}) else {throw Issue("Quiz auswählen.")}
            if action=="selectQuiz" {prefs.selected=id;break}
            try require(id==selected)
            let pack=try read(id),old=try saved(id)
            var args:Object=["questions":pack.questions,"settings":prefs.settings]
            if action=="resume" {
                try require(old != nil && carry==0)
                args["saved"]=old
            } else {
                try require(item["status"] as? String != "paused" || m["confirmed"] as? Bool==true,"Neustart bitte bestätigen.")
                if let saved=old,item["status"] as? String != "new" {
                    try json(saved).write(to:url("Archiv/\(id)-\(UUID().uuidString).json"),options:.atomic)
                }
            }
            try engine.run("begin",args)
            active=pack;carry=0;try save()
        default: throw Issue("Unbekannte Aktion.")
        }
        turn=UUID().uuidString;try persist()
    }
    func view(_ key:String,online:[String])throws->Object {
        if !home {
            guard let v=try engine.run("view",["key":key,"online":online]) as? Object else {throw Issue("Ansicht nicht verfügbar.")}
            return v
        }
        var v:Object=["phase":"start","turn":turn,"teams":[],"enabled":prefs.enabled,"index":-1,"test":false,"maxTeams":4,"now":now(),"total":items.first(where:{$0["id"] as? String==selected})?["total"] ?? 0]
        if key=="host" {v["library"]=["items":items,"selected":selected,"issues":issues,"carry":carry,"settings":prefs.settings] as Object}
        return v
    }
}
