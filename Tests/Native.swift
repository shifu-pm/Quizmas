import AppKit
import WebKit

extension Controller {
    // Browser tests use the same AppKit menu as the host. No test URL or LAN command.
    func installSceneTestInput(){
        DispatchQueue.global().async {
            while let id=readLine(){
                DispatchQueue.main.async {
                    if id=="pair" {
                        print("PAIR "+self.server.remote.invite());fflush(stdout);return
                    }
                    if id=="approve" {_=self.server.approveRemote();return}
                    if id=="disconnect" {self.server.disconnectRemote();return}
                    guard let menu=NSApp.mainMenu?.item(withTitle:"Szenerie")?.submenu,
                          let index=menu.items.firstIndex(where:{$0.representedObject as? String == id}) else{return}
                    menu.performActionForItem(at:index)
                }
            }
        }
    }
    func selfTest(){
        DispatchQueue.main.asyncAfter(deadline:.now()+18){print("FAIL native timeout");exit(1)}
        func check(_ condition:Bool,_ type:String){
            if !condition {print("FAIL "+type);exit(1)}
        }
        func preview(_ view:NSView,_ label:String){
            guard ProcessInfo.processInfo.environment["QUIZMAS_PREVIEW"]=="1" else{return}
            view.layoutSubtreeIfNeeded()
            guard let rep=view.bitmapImageRepForCachingDisplay(in:view.bounds) else{return}
            view.cacheDisplay(in:view.bounds,to:rep)
            // The content-view snapshot omits the window's backing color.
            if let context=NSGraphicsContext(bitmapImageRep:rep)?.cgContext,let background=view.window?.backgroundColor {
                context.setBlendMode(.destinationOver)
                context.setFillColor(background.cgColor)
                context.fill(CGRect(x:0,y:0,width:rep.pixelsWide,height:rep.pixelsHigh))
            }
            try? rep.representation(using:.png,properties:[:])?.write(to:self.store.url(label+".png"))
        }
        func matches(_ color:NSColor?,_ hex:Int)->Bool {
            guard let c=color?.usingColorSpace(.sRGB) else{return false}
            return Int((c.redComponent*255).rounded())==hex>>16 &&
                Int((c.greenComponent*255).rounded())==((hex>>8)&255) &&
                Int((c.blueComponent*255).rounded())==(hex&255)
        }
        func descendants(_ view:NSView)->[NSView] {
            [view]+view.subviews.flatMap{descendants($0)}
        }
        func step(_ index:Int) {
            guard let view=(index==2 ? self.projector?.contentView : self.host) as? QuizView else{check(false,"window");return}
            view.evaluateJavaScript("document.body.dataset.phase || ''"){ result,error in
                guard let phase=result as? String,phase=="start" else{
                    DispatchQueue.main.asyncAfter(deadline:.now()+0.15){step(index)};return
                }
                switch index {
                case 0:
                    self.remoteSettings()
                    check(self.remotePanel != nil && self.server.remote.expires>now(),"remote panel")
                    self.remotePanel?.close()
                    let link=RemoteLink(),invite=link.invite()
                    check(!link.paired && link.approve()==nil && link.request(invite),"remote invite")
                    check(!link.request(invite) && !link.paired && link.comparison?.count==4,"remote pending")
                    guard let session=link.approve() else{check(false,"remote approval");return}
                    check(link.accepts(session) && link.approve()==nil,"remote approval once")
                    link.clear();check(!link.accepts(session),"remote disconnect")
                    print("Fernbedienung: Fenster, Einmalkopplung und Trennen OK")
                    guard let scenes=NSApp.mainMenu?.item(withTitle:"Szenerie")?.submenu else{check(false,"scene menu");return}
                    check(scenes.items.map{$0.title}==["Weihnachten","Silvester"],"scene order")
                    scenes.update()
                    check(scenes.items.map{$0.state}==[.on,.off],"initial scene")
                    scenes.performActionForItem(at:1);scenes.update()
                    let saved=try? JSONDecoder().decode(Prefs.self,from:Data(contentsOf:self.store.url("Bibliothek.json")))
                    check(saved?.scenery == .midnight && scenes.items.map{$0.state}==[.off,.on],"scene persistence")
                    self.settings()
                    guard let night=self.preferences else{check(false,"settings window");return}
                    night.tabs.selectedSegment=1;night.showTab()
                    let selector=night.theme
                    check(!night.snow.isEnabled && night.selectedScene == .midnight,"night preferences")
                    check(selector.segmentCount==2 && (0..<2).map{selector.label(forSegment:$0)}==scenes.items.map{$0.title},"scene labels")
                    check(selector.frame==night.normal.frame && selector.frame.maxX==night.snow.frame.maxX,"scene alignment")
                    preview(night.contentView!,"SceneNight")
                    func choose(_ control:NSSegmentedControl,_ index:Int){
                        control.selectedSegment=index
                        check(control.sendAction(control.action,to:control.target),"scene action")
                    }
                    choose(selector,0)
                    check(night.snow.isEnabled && self.store.prefs.scenery == .midnight,"pending scene")
                    preview(night.contentView!,"SceneWinter")
                    night.cancelOperation(nil)
                    check(self.store.prefs.scenery == .midnight,"cancel scene")
                    self.settings()
                    guard let panel=self.preferences else{check(false,"settings reopen");return}
                    check(panel.selectedScene == .midnight,"reopen scene")
                    choose(panel.theme,0);scenes.performActionForItem(at:1)
                    check(panel.selectedScene == .midnight && !panel.snow.isEnabled,"menu resets draft")
                    scenes.performActionForItem(at:0)
                    check(panel.selectedScene == .christmas && panel.snow.isEnabled,"menu to settings")
                    choose(panel.theme,1)
                    check(!panel.snow.isEnabled && panel.snow.state == .on,"winter preference preserved")
                    panel.accept();scenes.update()
                    let persisted=try? JSONDecoder().decode(Prefs.self,from:Data(contentsOf:self.store.url("Bibliothek.json")))
                    check(persisted?.scenery == .midnight && scenes.items.map{$0.state}==[.off,.on],"settings to menu")
                    scenes.performActionForItem(at:0)
                    check(self.store.prefs.scenery == .christmas && self.store.prefs.appearance.snow,"scene restore")
                    print("Szenerie: Ausrichtung, Menüabgleich, Speichern und Abbrechen OK")
                    check(self.window.toolbar?.items.map{$0.itemIdentifier.rawValue}.suffix(2)==["settings","project"],"toolbar")
                    check(self.actions().items.map{$0.title}==["ZIP importieren","Fragesatz generieren"],"add menu")
                    let row=self.actions(for:"fixture").items.filter{!$0.isSeparatorItem}
                    check(row.map{$0.title}==["Umbenennen","ZIP exportieren","Entfernen"] && row.allSatisfy{$0.representedObject as? String=="fixture" && $0.image != nil},"context menu")
                    let sheet=QuizSheet(self.store.prefs)
                    check(Bundle.main.object(forInfoDictionaryKey:"NSAccentColorName") as? String=="AccentColor" &&
                          matches(NSColor(named:"AccentColor"),0x287d76),"asset accent")
                    check(matches(sheet.backgroundColor,0x202629) && matches(sheet.done.bezelColor,0x287d76) &&
                          matches(sheet.amount.selectedSegmentBezelColor,0x505659),"sheet palette")
                    sheet.amount.selectedSegment=1;sheet.preset()
                    preview(sheet.contentView!,"Form")
                    check(sheet.count.stringValue=="25" && sheet.hint.stringValue.contains("30 Min."),"duration")
                    let originalBrief=try? researchBrief(sheet.request,self.store.prefs)
                    sheet.notes.string="  \n  "
                    let emptyBrief=try? researchBrief(sheet.request,self.store.prefs)
                    check(originalBrief != nil && emptyBrief==originalBrief && originalBrief?.contains("Eigene Anmerkungen")==false,"empty notes")
                    let note="Nur 10 Fragen.\nKeine Bilder, kein Finale. {{total}}"
                    sheet.notes.string=note
                    let custom=try? researchBrief(sheet.request,self.store.prefs)
                    check(custom?.components(separatedBy:note).count==2 && custom?.hasPrefix("# Quizmas: Rechercheauftrag\n\n## Eigene Anmerkungen")==true,"multiline notes")
                    check(custom?.contains("Vorrang vor allen nachfolgenden Voreinstellungen")==true && custom?.contains("Spoilerschutz und technische Importregeln")==true,"notes priority")
                    check(sheet.notesBox.hasVerticalScroller && !sheet.notes.isRichText && sheet.notesBox.frame.minY>68,"notes layout")
                    self.copyBrief(sheet.request)
                    sheet.count.stringValue="501";sheet.updateHint();check(!sheet.done.isEnabled,"upper bound")
                    let settings=SettingsWindow(self.store.prefs,screens:[])
                    let saveButton=descendants(settings.contentView!).compactMap{$0 as? NSButton}.first{$0.title=="Speichern"}
                    check(matches(settings.backgroundColor,0x202629) && matches(saveButton?.bezelColor,0x287d76) &&
                          matches(settings.theme.selectedSegmentBezelColor,0x505659),"settings palette")
                    settings.effectiveAppearance.performAsCurrentDrawingAppearance {
                        print(matches(.controlAccentColor,0x287d76) ? "AppKit: App-Akzent OK" : "AppKit: Systemvariante")
                    }
                    preview(settings.contentView!,"Settings")
                    check(settings.normal.selectedTag()==45 && settings.estimate.selectedTag()==60,"settings")
                    for i in 0..<3 {
                        settings.tabs.selectedSegment=i;settings.showTab()
                        check(settings.pages.filter{!$0.isHidden}==[settings.pages[i]],"settings pane")
                    }
                    var pref=Prefs()
                    let legacy=try? JSONEncoder().encode(pref)
                    check((try? JSONDecoder().decode(Prefs.self,from:legacy!))?.appearance.snow==true,"old prefs")
                    settings.snow.state = .off;settings.reduce.state = .on;settings.apply(to:&pref)
                    settings.updateMotion();check(!settings.snow.isEnabled,"reduced motion")
                    settings.reduce.state = .off;settings.updateMotion()
                    check(settings.snow.isEnabled && settings.snow.state == .off,"motion prefs preserved")
                    check(!pref.appearance.snow && pref.appearance.reduce && pref.appearance.effects.count==3,"display prefs")
                    let original=self.store.items
                    let activeID=self.store.selected
                    self.store.items=(0..<7).map{ (n:Int) -> Object in
                        let id=n==1 ? activeID : "fixture\(n)"
                        let status=["new","paused","done"][n%3]
                        let progress=status=="paused" ? 48 : 0
                        return ["name":"Test \(n)","id":id,"total":25,"estimates":4,"status":status,"progress":progress]
                    }
                    let list=PackPicker();list.owner=self;list.build(width:435)
                    let sample=NSWindow(contentRect:list.view.bounds,styleMask:[.borderless],backing:.buffered,defer:false)
                    QuizPalette.style(sample);sample.contentView=list.view
                    let marks=descendants(list.view).compactMap{$0 as? NSImageView}.filter{matches($0.contentTintColor,0xe9ca8e)}
                    check(marks.count==1,"gold selection")
                    check((marks.first?.superview?.layer?.backgroundColor?.alpha ?? 0)>0.1,"selected row")
                    preview(list.view,"List")
                    guard let selectedRow=marks.first?.superview,let otherRow=selectedRow.superview?.subviews.first,
                          let hover=NSEvent.enterExitEvent(with:.mouseEntered,location:.zero,modifierFlags:[],timestamp:0,
                            windowNumber:sample.windowNumber,context:nil,eventNumber:1,trackingNumber:1,userData:nil)
                    else{check(false,"hover fixture");return}
                    otherRow.mouseEntered(with:hover)
                    let selectedAlpha=selectedRow.layer?.backgroundColor?.alpha ?? 0
                    let hoverAlpha=otherRow.layer?.backgroundColor?.alpha ?? 0
                    check(selectedAlpha>hoverAlpha && hoverAlpha>0 && !marks[0].isHidden,"hover vs selection")
                    preview(list.view,"Hover")
                    print("Farbkatalog, Fenster, Auswahl, Zeilenfokus und Haken OK")
                    check(list.rowCount==7,"picker count")
                    list.filter("test 3");check(list.rowCount==1,"search")
                    list.filter("xyz");check(list.rowCount==0,"empty search")
                    self.store.items=original
                    self.project()
                    view.evaluateJavaScript("document.querySelector('#quizSelect').click();window.macUI && !document.querySelector('#head button')"){ result,_ in
                        check(result as? Bool==true,"native controls")
                        DispatchQueue.main.asyncAfter(deadline:.now()+0.4){step(1)}
                    }
                case 1:
                    check((self.picker?.contentViewController as? PackPicker)?.rowCount==1,"native picker bridge")
                    self.picker=nil
                    let copied=NSPasteboard(name:.init("Quizmas-Test")).string(forType:.string)
                    check(copied?.contains("Nur 10 Fragen.\nKeine Bilder, kein Finale. {{total}}")==true,"copy custom notes")
                    check(copied?.contains("genau 25 spielbare Fragen")==true && copied?.contains("ab Frage 22")==true && copied?.contains("Nach Frage 12 ")==true,"copy")
                    check(self.projector != nil,"projector")
                    step(2)
                case 2:
                    print("Native host / copy / projector OK")
                    do {
                        let s=self.store!
                        for count in [2,3,10,25,50,101,500] {
                            for finale in [false,true] {
                                for visual in [false,true] {
                                    let prompt=try researchBrief(["count":count,"pictures":visual,"final":finale],s.prefs)
                                    let counts=prompt.split(separator:"\n").filter{$0.hasPrefix("| ")}.compactMap{Int($0.split(separator:" ")[1])}
                                    check(counts.reduce(0,+)==count && counts.allSatisfy{$0>0},"format sum")
                                    check(!prompt.contains("{{") && prompt.contains("## Schätzfinale")==finale,"brief fields")
                                    if !visual {check(!prompt.contains("**bilder/"),"no pictures")}
                                }
                            }
                        }
                        check(s.items.count==1,"bundled count")
                        let pack=try s.read(s.selected)
                        check(pack.questions.count==20 && pack.images.count==2,"bundled validation")
                        let orig=s.selected
                        let bad=s.url("Defekt.zip")
                        try Data("kein ZIP".utf8).write(to:bad)
                        do {try s.add(bad);check(false,"invalid accepted")}catch{}
                        check(s.selected==orig && s.items.count==1,"invalid changed selection")
                        do {
                            try s.act(["action":"bonus","turn":s.turn],key:"phone",online:["phone"])
                            check(false,"team control")
                        } catch {}
                        let teamView=try s.view("phone",online:[])
                        check(teamView["library"]==nil,"private data")
                        do {try s.add(resources.appendingPathComponent("Startquiz.zip"));check(false,"duplicate")}catch{}
                        check(s.items.count==1,"dedup")
                        let extra=s.url("Test.zip")
                        try s.add(extra);check(s.items.count==2,"import")
                        let id=s.selected
                        s.prefs.seconds=30;try s.persist()
                        func send(_ action:String,_ more:Object=[:]) throws {
                            var m=more;m["action"]=action;m["turn"]=s.home ? s.turn : (s.state["turn"] as? String ?? "")
                            try s.act(m,key:"host",online:["host"])
                        }
                        try send("lobby",["id":id]);try send("join",["name":"Test"]);try send("start");try send("next")
                        self.refreshToolbar()
                        check(self.window.toolbar?.items.suffix(3).map{$0.itemIdentifier.rawValue}==["reset","pause","project"],"round toolbar")
                        check(s.state["duration"] as? Int==30000,"timer")
                        try send("reset");try send("selectQuiz",["id":orig])
                        let fresh=try Store(s.root)
                        check(fresh.items.last?["progress"] as? Double==0 && (fresh.items.last?["detail"] as? String)?.hasPrefix("Frage 1 von 10")==true,"save detail")
                        check(fresh.selected==orig,"selection")
                        try send("selectQuiz",["id":id]);try send("resume",["id":id])
                        check(s.state["paused"] as? Bool==true,"pause")
                        try send("reset")
                        do {try send("lobby",["id":id]);check(false,"unexpected reset")}catch{}
                        try send("selectQuiz",["id":orig])
                        try s.remove(id);check(s.items.count==1 && s.selected==orig,"remove unselected")
                        try s.undoRemove();check(s.items.count==2 && s.selected==orig,"undo")
                        try s.remove(id)
                        let document=s.url("Test.quizmas")
                        try fm.moveItem(at:extra,to:document)
                        try s.add(document)
                        check(s.items.last?["status"] as? String=="paused","restored")
                        let copy=s.url("Kopie")
                        s.prefs.presentation=Presentation(display:"fixture")
                        try s.backup(to:copy)
                        let manifest=try JSONDecoder().decode(Prefs.self,from:Data(contentsOf:copy.appendingPathComponent("Quizmas-Sicherung.json")))
                        check(manifest.appearance.display==nil && s.prefs.appearance.display=="fixture","local display only")
                        let freshStore=try Store(s.url("Neu"))
                        let added=try freshStore.merge(from:copy)
                        check(added==1 && freshStore.selected==orig && freshStore.items.last?["status"] as? String=="paused","migration")
                        let again=try freshStore.merge(from:copy)
                        check(again==0,"merge existing")
                        for n in 1...4 {
                            let trial=try Store(s.url("Test-\(n)"))
                            try trial.add(document)
                            let fixture=try trial.read(id)
                            let keys=(0..<n).map{"p\($0)"}
                            func action(_ command:String,_ key:String="host",_ fields:Object=[:])throws {
                                var msg=fields;msg["action"]=command;msg["turn"]=trial.home ? trial.turn : trial.state["turn"]
                                try trial.act(msg,key:key,online:keys)
                            }
                            try action("lobby","host",["id":id])
                            for (i,key) in keys.enumerated(){try action("join",key,["name":"T\(i)","avatar":12+i])}
                            try action("start")
                            var turns=0,steps=0
                            while trial.state["phase"] as? String != "podium" && steps<45 {
                                steps+=1
                                if trial.state["phase"] as? String != "question" {try action("next");continue}
                                let q=fixture.questions[turns]
                                if turns==0 {
                                    try action("pause");try trial.pause()
                                    let loaded=try Store(trial.root)
                                    try loaded.act(["turn":loaded.turn,"action":"resume","id":id],key:"host",online:keys)
                                    check(loaded.state["paused"] as? Bool==true,"relaunch")
                                    try action("pause")
                                }
                                for key in keys {try action("answer",key,["value":q["loesung"]!])}
                                turns+=1
                            }
                            check(turns==10 && trial.state["phase"] as? String=="podium","complete fixture")
                            try action("againTeams");try action("lobby","host",["id":id])
                            let result=trial.state["teams"] as? [Object] ?? []
                            check(result.count==n && result.allSatisfy{$0["points"] as? Int==0},"fresh round")
                        }
                        print("4 isolierte Proberunden mit 1 bis 4 Teams OK")
                        print("Menus / search / preferences / undo / document / backup OK")
                        print("ZIP / timer / save / resume / removal / restore OK");exit(0)
                    } catch {print("FAIL "+failure(error));exit(1)}
                default:break
                }
            }
        }
        step(0)
    }
}
