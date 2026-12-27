import AppKit

extension Store {
    // Private migration copy. No archives, imported source paths or unrelated files.
    func backup(to directory:URL)throws {
        try require(home && issues.isEmpty,"Bitte zuerst die Importhinweise prüfen.")
        try fm.createDirectory(at:directory,withIntermediateDirectories:false,attributes:[.posixPermissions:0o700])
        for id in prefs.ids {
            _=try read(id)
            try fm.copyItem(at:packURL(id),to:directory.appendingPathComponent(id+".zip"))
            if let state=try saved(id) {
                try json(state).write(to:directory.appendingPathComponent(id+".json"),options:.withoutOverwriting)
            }
        }
        var meta=prefs
        meta.presentation?.display=nil
        meta.names=meta.names.filter{prefs.ids.contains($0.key)}
        try JSONEncoder().encode(meta).write(to:directory.appendingPathComponent("Quizmas-Sicherung.json"),options:.withoutOverwriting)
    }
    func merge(from directory:URL)throws->Int {
        try require(home)
        let invalid="Keine gültige Quizmas-Sicherung."
        func data(_ file:String,_ limit:Int)throws->Data {
            let url=directory.appendingPathComponent(file)
            let info=try url.resourceValues(forKeys:[.isRegularFileKey,.fileSizeKey,.isSymbolicLinkKey])
            try require(info.isRegularFile==true && info.isSymbolicLink != true && (info.fileSize ?? Int.max)<=limit,invalid)
            return try Data(contentsOf:url)
        }
        let meta=try JSONDecoder().decode(Prefs.self,from:data("Quizmas-Sicherung.json",4*mb))
        try require(Set(meta.ids).count==meta.ids.count && meta.ids.count<=2000,invalid)
        let ids=meta.ids.filter{!prefs.ids.contains($0)}
        var next=prefs,created=[URL]()
        do {
            for id in ids {
                try require(id.count==64 && id.allSatisfy{$0.isHexDigit},invalid)
                let bytes=try data(id+".zip",96*mb)
                let pack=try Pack(data:bytes,fallback:"Quiz",engine:engine)
                try require(pack.id==id,invalid)
                try bytes.write(to:packURL(id),options:.withoutOverwriting);created.append(packURL(id))
                let save=id+".json"
                if fm.fileExists(atPath:directory.appendingPathComponent(save).path) && !fm.fileExists(atPath:saveURL(id).path) {
                    let bytes=try data(save,4*mb)
                    guard let state=try decode(bytes) as? Object,let teams=state["teams"] as? [Object],teams.count<=4,
                          let phase=state["phase"] as? String,["lobby","rules","question","reveal","half","finale","podium"].contains(phase),
                          let index=state["index"] as? Int,(-1..<pack.questions.count).contains(index),
                          teams.allSatisfy({($0["name"] as? String)?.count ?? 21 <= 20 && (0...3).contains($0["id"] as? Int ?? -1)}) else{throw Issue(invalid)}
                    try bytes.write(to:saveURL(id),options:.withoutOverwriting);created.append(saveURL(id))
                }
                let name=String((meta.names[id] ?? pack.name).prefix(100))
                var title=name,n=1
                while next.ids.contains(where:{next.names[$0]==title}) {n+=1;title=name+" (\(n))"}
                next.ids.append(id);next.names[id]=title
            }
            try JSONEncoder().encode(next).write(to:url("Bibliothek.json"),options:.atomic)
        } catch {
            for file in created {try? fm.removeItem(at:file)}
            throw error
        }
        prefs=next;try refresh()
        return ids.count
    }
}

extension Controller {
    @objc func backup(){folder(restore:false)}
    @objc func restoreBackup(){folder(restore:true)}
    private func folder(restore:Bool){
        guard checkHome() else{return}
        let panel=NSOpenPanel()
        panel.canChooseDirectories=true;panel.canChooseFiles=false;panel.canCreateDirectories = !restore
        panel.prompt=restore ? "Ergänzen" : "Sichern"
        panel.message=restore ? "Nur eigene Sicherung wählen. Ergänzt fehlende Quizze mit Spielständen. Bestehende Daten und Einstellungen bleiben unverändert." :
            "Lokalen Ordner wählen. Die Sicherung enthält auch private Teamdaten und Spielstände. Nicht weitergeben."
        panel.beginSheetModal(for:window){[weak self] result in
            guard let self=self,result == .OK,let dir=panel.url,self.home else{return}
            do {
                if restore {
                    let n=try self.store.merge(from:dir)
                    self.server.broadcast();self.toast(n==1 ? "1 Fragesatz ergänzt" : "\(n) Fragesätze ergänzt")
                } else {
                    let date=DateFormatter();date.dateFormat="yyyy-MM-dd HH.mm.ss"
                    try self.store.backup(to:dir.appendingPathComponent("Quizmas "+date.string(from:Date())))
                    self.toast("Bibliothek gesichert")
                }
            } catch {self.toast(failure(error))}
        }
    }
}
