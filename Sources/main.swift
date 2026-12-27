import AppKit
import WebKit
import UniformTypeIdentifiers

final class QuizView:WKWebView {
    var dropped:((URL)->Void)?
    func file(_ sender:NSDraggingInfo)->URL? {
        let items=sender.draggingPasteboard.readObjects(forClasses:[NSURL.self],options:[.urlReadingFileURLsOnly:true]) as? [URL]
        return items?.count==1 ? items?.first : nil
    }
    func highlight(_ flag:Bool){
        evaluateJavaScript("document.body.classList.toggle('dropping',\(flag))",completionHandler:nil)
    }
    override func draggingEntered(_ sender:NSDraggingInfo)->NSDragOperation {
        guard dropped != nil,file(sender) != nil else{return []}
        highlight(true);return .copy
    }
    override func draggingUpdated(_ sender:NSDraggingInfo)->NSDragOperation {dropped != nil && file(sender) != nil ? .copy : []}
    override func draggingExited(_ sender:NSDraggingInfo?){highlight(false)}
    override func prepareForDragOperation(_ sender:NSDraggingInfo)->Bool {file(sender) != nil}
    override func performDragOperation(_ sender:NSDraggingInfo)->Bool {
        highlight(false)
        guard let file=file(sender),let operation=dropped else{return false}
        operation(file);return true
    }
}

final class Controller:NSObject,NSApplicationDelegate,NSWindowDelegate,WKNavigationDelegate,WKScriptMessageHandler {
    var store:Store!,server:Server!
    var window:NSWindow!, projector:NSWindow?
    var activity:NSObjectProtocol?
    var host:QuizView? {window?.contentView as? QuizView}
    var home:Bool {store?.home==true}
    var qa=false
    var queued:[URL]=[]
    var picker:NSPopover?
    var preferences:SettingsWindow?
    var remotePanel:RemotePanel?
    var sessionDisplay:String?
    var projectionDisplay:String?
    var toolbarState=""
    var opened=false
    func application(_ application:NSApplication,open urls:[URL]){
        let incoming=urls.filter{$0.pathExtension.lowercased()=="quizmas" && $0.isFileURL}
        if !opened {queued+=incoming;return}
        if !qa {window.makeKeyAndOrderFront(nil);NSApp.activate(ignoringOtherApps:true)}
        for file in incoming {ingest(file)}
    }
    func applicationDidFinishLaunching(_ notification:Notification){
        do {
            #if TEST_BUILD
            qa=true
            guard let path=ProcessInfo.processInfo.environment["QUIZMAS_TEST"], !path.isEmpty else { exit(2) }
            let dir=URL(fileURLWithPath:path)
            #else
            let dir=try fm.url(for:.applicationSupportDirectory,in:.userDomainMask,appropriateFor:nil,create:true).appendingPathComponent("Quizmas Community")
            #endif
            store=try Store(dir)
            server=try Server(store,port:qa ? 2489 : 2415,local:qa)
            server.onReady={ [weak self] in self?.ready() }
            server.onError={ [weak self] s in self?.fail(s) }
            server.start()
        }catch{fail(failure(error))}
    }
    func fail(_ text:String) {
        if qa {print("ERROR: "+text);exit(1)}
        let alert=NSAlert();alert.messageText="Quizmas";alert.informativeText=text;alert.runModal()
        NSApp.terminate(nil)
    }
    func ready() {
        #if TEST_BUILD
        if ProcessInfo.processInfo.environment["QUIZMAS_BROWSER"]=="1" {
            menu()
            installSceneTestInput()
            print("READY "+server.secret);fflush(stdout);return
        }
        #endif
        menu()
        window=makeWindow(false)
        configureToolbar()
        server.onChange={ [weak self] in self?.refreshToolbar() }
        activity=ProcessInfo.processInfo.beginActivity(options:[.idleSystemSleepDisabled,.userInitiated],reason:"Lokale Quizrunde")
        if !qa {window.makeKeyAndOrderFront(nil);NSApp.activate(ignoringOtherApps:true)}
        #if TEST_BUILD
        selfTest()
        #endif
    }
    func makeWindow(_ screen:Bool,on target:NSScreen?=nil)->NSWindow {
        let display=target ?? NSScreen.main
        let bounds=display?.visibleFrame ?? NSRect(x:0,y:0,width:1280,height:800)
        let width=min(bounds.width-36,screen ? 1280 : 1360)
        let height=min(bounds.height-68,screen ? width*9/16 : width*0.64)
        let rect=NSRect(x:bounds.midX-width/2,y:bounds.midY-height/2,width:width,height:height)
        let w=NSWindow(contentRect:rect,styleMask:[.titled,.closable,.miniaturizable,.resizable],backing:.buffered,defer:false)
        w.title=screen ? "Quizmas · Beamer" : "Quizmas"
        w.minSize=NSSize(width:940,height:610)
        w.isReleasedWhenClosed=false;w.delegate=self;w.collectionBehavior=[.fullScreenPrimary]
        w.backgroundColor=NSColor(srgbRed:0.04,green:0.18,blue:0.17,alpha:1)
        w.appearance=NSAppearance(named:.darkAqua)
        if !qa && !screen {
            let key="QuizmasHost"
            if w.setFrameUsingName(key),!NSScreen.screens.contains(where:{$0.visibleFrame.intersection(w.frame).width>300 && $0.visibleFrame.intersection(w.frame).height>170}) {
                w.setFrame(w.frameRect(forContentRect:rect),display:false)
            }
            w.setFrameAutosaveName(key)
        }
        let config=WKWebViewConfiguration()
        config.websiteDataStore = .nonPersistent()
        config.userContentController.add(self,name:"quizmas")
        config.userContentController.addUserScript(WKUserScript(source:"window.quizmasTicket='\(server.secret)';window.macUI=true;",injectionTime:.atDocumentStart,forMainFrameOnly:true))
        let view=QuizView(frame:NSRect(origin:.zero,size:rect.size),configuration:config)
        view.navigationDelegate=self;view.underPageBackgroundColor=w.backgroundColor
        if !screen {
            view.registerForDraggedTypes([.fileURL])
            view.dropped={ [weak self] url in self?.ingest(url) }
        }
        w.contentView=view
        view.load(URLRequest(url:URL(string:server.base+(screen ? "/leinwand" : "/host"))!))
        w.makeFirstResponder(view)
        return w
    }
    func webView(_ view:WKWebView,decidePolicyFor navigationAction:WKNavigationAction,decisionHandler:@escaping(WKNavigationActionPolicy)->Void){
        let ok=navigationAction.request.url?.absoluteString==server.base+(view===host ? "/host" : "/leinwand")
        decisionHandler(ok ? .allow : .cancel)
    }
    func webViewWebContentProcessDidTerminate(_ view:WKWebView){view.reload()}
    func webView(_ view:WKWebView,didFailProvisionalNavigation navigation:WKNavigation!,withError error:Error){
        if (error as NSError).code != NSURLErrorCancelled {fail("Das lokale Spielfenster konnte nicht geladen werden.")}
    }
    func windowWillClose(_ note:Notification){
        if note.object as? NSWindow === projector {
            (projector?.contentView as? QuizView)?.configuration.userContentController.removeScriptMessageHandler(forName:"quizmas")
            projector=nil;projectionDisplay=nil
        }
        else if note.object as? NSWindow === window {NSApp.terminate(nil)}
    }
    func applicationShouldTerminate(_ sender:NSApplication)->NSApplication.TerminateReply {
        do {try store?.pause()} catch {
            let alert=NSAlert();alert.messageText="Speichern fehlgeschlagen";alert.informativeText="Quizmas trotzdem beenden?"
            alert.addButton(withTitle:"Abbrechen");alert.addButton(withTitle:"Beenden")
            if alert.runModal() != .alertSecondButtonReturn {return .terminateCancel}
        }
        return .terminateNow
    }
    func applicationWillTerminate(_ note:Notification){
        server?.stop()
        if let activity=activity {ProcessInfo.processInfo.endActivity(activity)}
    }
    func userContentController(_ controller:WKUserContentController,didReceive message:WKScriptMessage){
        guard message.frameInfo.isMainFrame else{return}
        if let request=message.body as? Object,let action=request["action"] as? String {
            guard message.webView === host,home else{return}
            if action=="menu" || action=="picker" {showMenu(request)}
            return
        }
        guard let name=message.body as? String else{return}
        if name=="full"{message.webView?.window?.toggleFullScreen(nil);return}
        guard message.webView === host else{return}
        switch name {
        case "ready":
            if !opened {
                opened=true;let pending=queued;queued=[];for url in pending {ingest(url)}
                if !qa && store.prefs.appearance.automatic && !otherScreens.isEmpty {project()}
            }
        case "undo":undoRemoval()
        case "project":project()
        case "import":choose()
        case "settings":settings()
        default:break
        }
    }
    func menu(){
        let main=NSMenu()
        func section(_ title:String)->NSMenu {
            let entry=NSMenuItem(title:title,action:nil,keyEquivalent:"")
            let sub=NSMenu(title:title);entry.submenu=sub;main.addItem(entry);return sub
        }
        func add(_ m:NSMenu,_ label:String,_ action:Selector,_ key:String="",_ target:AnyObject?=nil){
            let item=NSMenuItem(title:label,action:action,keyEquivalent:key);item.target=target;m.addItem(item)
        }
        let app=section("Quizmas")
        add(app,"Über Quizmas",#selector(NSApplication.orderFrontStandardAboutPanel(_:)))
        add(app,"Einstellungen …",#selector(settings),",",self)
        add(app,"Fernbedienung verbinden …",#selector(remoteSettings),"",self)
        app.addItem(.separator());add(app,"Quizmas ausblenden",#selector(NSApplication.hide(_:)),"h")
        add(app,"Quizmas beenden",#selector(NSApplication.terminate(_:)),"q")
        let file=section("Ablage")
        add(file,"Fragesatz importieren …",#selector(choose),"o",self)
        add(file,"Fragesatz generieren …",#selector(generate),"",self)
        add(file,"Als Quizmas-Datei teilen …",#selector(sharePack),"",self)
        file.addItem(.separator())
        add(file,"Bibliothek sichern …",#selector(backup),"",self)
        add(file,"Bibliothek übernehmen …",#selector(restoreBackup),"",self)
        add(file,"Mitgeliefertes Quiz laden",#selector(restore),"",self)
        file.addItem(.separator());add(file,"Fenster schließen",#selector(NSWindow.performClose(_:)),"w")
        let edit=section("Bearbeiten")
        add(edit,"Entfernen rückgängig",#selector(undoRemoval),"",self)
        edit.addItem(.separator())
        add(edit,"Widerrufen",Selector(("undo:")),"z")
        for (s,a,k) in [("Ausschneiden","cut:","x"),("Kopieren","copy:","c"),("Einsetzen","paste:","v"),("Alles auswählen","selectAll:","a")] {add(edit,s,Selector(a),k)}
        let scenes=section("Szenerie")
        for scene in Scenery.allCases {
            add(scenes,scene.title,#selector(selectScenery(_:)),"",self)
            scenes.items.last?.representedObject=scene.rawValue
        }
        let windows=section("Fenster");NSApp.windowsMenu=windows
        add(windows,"Beamer öffnen",#selector(project),"b",self)
        add(windows,"Minimieren",#selector(NSWindow.performMiniaturize(_:)),"m")
        NSApp.mainMenu=main
    }
    func toast(_ text:String,undo:Bool=false){
        host?.callAsyncJavaScript("feedback(text,undo)",arguments:["text":text,"undo":undo],in:nil,in:.page,completionHandler:nil)
    }
    func commit(_ operation:() throws->Void,_ success:String){
        do {try operation();server.broadcast();toast(success)}catch{server.broadcast();toast(failure(error))}
    }
    func checkHome()->Bool {
        guard home else{toast("Bitte zuerst zum Startbildschirm wechseln.");return false}
        return true
    }
    func ingest(_ file:URL){
        guard checkHome() else{return}
        do {
            try store.add(file);server.broadcast()
            let n=store.items.first(where:{$0["id"] as? String==store.selected})?["total"] as? Int ?? 0
            toast("Importiert · \(n) Fragen")
        } catch {server.broadcast();toast(failure(error))}
    }
    @objc func restore(){
        guard checkHome() else{return}
        commit({try store.add(resources.appendingPathComponent("Startquiz.zip"),title:"Quizmas · Knobelrunde")},"Quiz geladen")
    }
    @objc func choose(){
        guard checkHome() else{return}
        let panel=NSOpenPanel();panel.allowedContentTypes=[.zip,.quizmas];panel.canChooseDirectories=false
        panel.prompt="Importieren";panel.message="ZIP oder Quizmas-Datei auswählen. Das Original bleibt unverändert."
        panel.beginSheetModal(for:window){[weak self] response in if response == .OK,let url=panel.url {self?.ingest(url)}}
    }
    func copyBrief(_ request:Object){
        guard let brief=try? researchBrief(request,store.prefs) else {toast("Bitte prüfe die Angaben zum Fragesatz.");return}
        let board=qa ? NSPasteboard(name:.init("Quizmas-Test")) : .general
        board.clearContents()
        toast(board.setString(brief,forType:.string) ? "Rechercheauftrag kopiert" : "Kopieren fehlgeschlagen.")
    }
    func renameQuiz(_ id:String){
        let alert=NSAlert();alert.messageText="Quiz umbenennen"
        alert.informativeText="Der Name ändert sich nur in deiner Bibliothek."
        let edit=NSTextField(frame:NSRect(x:0,y:0,width:300,height:25))
        edit.stringValue=store.prefs.names[id] ?? "";alert.accessoryView=edit;alert.window.initialFirstResponder=edit
        alert.addButton(withTitle:"Speichern");alert.addButton(withTitle:"Abbrechen")
        alert.beginSheetModal(for:window){ [weak self] res in
            guard let self=self,res == .alertFirstButtonReturn,self.home,self.store.prefs.ids.contains(id) else{return}
            let title=edit.stringValue.trimmingCharacters(in:.whitespacesAndNewlines)
            self.commit({
                try require((1...100).contains(title.count),"Bitte 1 bis 100 Zeichen verwenden.")
                try require(!self.store.prefs.ids.contains{$0 != id && self.store.prefs.names[$0]==title},"Dieser Name wird bereits verwendet.")
                self.store.prefs.names[id]=title;try self.store.refresh()
            },"Name gespeichert")
        }
    }
    func exportQuiz(_ id:String,asDocument:Bool=false){
        let save=NSSavePanel();save.allowedContentTypes=asDocument ? [.quizmas] : [.zip]
        save.nameFieldStringValue=(store.prefs.names[id] ?? "Quiz").replacingOccurrences(of:"/",with:"-")+(asDocument ? ".quizmas" : ".zip")
        save.beginSheetModal(for:window){[weak self] res in
            guard let self=self,res == .OK,let dest=save.url else{return}
            self.commit({try Data(contentsOf:self.store.packURL(id)).write(to:dest,options:.atomic)},"Fragesatz ohne Spielstände exportiert")
        }
    }
    func removeQuiz(_ id:String){
        let alert=NSAlert()
        alert.messageText="„\(store.prefs.names[id] ?? "Quiz")“ aus der Bibliothek entfernen?"
        alert.informativeText="Dein Original und der Spielstand bleiben erhalten. Du kannst dieselbe ZIP später wieder importieren."
        alert.addButton(withTitle:"Abbrechen");alert.addButton(withTitle:"Entfernen")
        alert.beginSheetModal(for:window){[weak self] response in
            guard let self=self,response == .alertSecondButtonReturn else{return}
            do {try self.store.remove(id);self.server.broadcast();self.toast("Fragesatz entfernt",undo:true)}
            catch {self.toast(failure(error))}
        }
    }
    @objc func undoRemoval(){
        guard checkHome() else{return}
        commit({try store.undoRemove()},"Fragesatz wiederhergestellt")
    }
    @objc func sharePack(){
        guard checkHome(),!store.selected.isEmpty else{return}
        exportQuiz(store.selected,asDocument:true)
    }
}

let app=NSApplication.shared
let controller=Controller()
app.delegate=controller
#if TEST_BUILD
app.setActivationPolicy(.accessory)
#else
app.setActivationPolicy(.regular)
#endif
app.run()
