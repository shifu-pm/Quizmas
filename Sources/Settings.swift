import AppKit

extension NSScreen {
    var quizID:String? {
        guard let number=deviceDescription[NSDeviceDescriptionKey("NSScreenNumber")] as? NSNumber,
              let uuid=CGDisplayCreateUUIDFromDisplayID(number.uint32Value)?.takeRetainedValue() else{return nil}
        return CFUUIDCreateString(nil,uuid) as String
    }
}

final class SettingsWindow:NSWindow {
    let tabs=NSSegmentedControl(labels:["Spielregeln","Darstellung","Beamer"],trackingMode:.selectOne,target:nil,action:nil)
    let pages=(0..<3).map{_ in NSView(frame:NSRect(x:24,y:77,width:456,height:220))}
    let normal=NSPopUpButton(),estimate=NSPopUpButton(),target=NSPopUpButton()
    let bonus=NSSwitch(),snow=NSSwitch(),landscape=NSSwitch(),reduce=NSSwitch()
    let theme=NSSegmentedControl(labels:Scenery.allCases.map{$0.title},trackingMode:.selectOne,target:nil,action:nil)
    var selectedScene:Scenery {Scenery.allCases[theme.selectedSegment]}
    let automatic=NSSwitch(),full=NSSwitch(),remember=NSSwitch()
    var save:(()->Void)?
    init(_ prefs:Prefs,screens:[NSScreen]){
        let style=prefs.appearance
        super.init(contentRect:NSRect(x:0,y:0,width:504,height:352),styleMask:[.closable,.titled],backing:.buffered,defer:false)
        QuizPalette.style(self)
        title="Einstellungen";isReleasedWhenClosed=false
        func add(_ v:NSView,_ frame:NSRect,_ parent:NSView?=nil){
            v.frame=frame;(parent ?? contentView!).addSubview(v)
        }
        tabs.target=self;tabs.action=#selector(showTab);tabs.selectedSegment=0
        tabs.segmentDistribution = .fillEqually;QuizPalette.segments(tabs)
        tabs.setAccessibilityLabel("Bereich")
        add(tabs,NSRect(x:56,y:304,width:392,height:28))
        for (index,page) in pages.enumerated(){
            contentView!.addSubview(page)
            let box=NSBox()
            box.boxType = .custom;box.cornerRadius=10
            box.borderColor = .separatorColor;box.borderWidth=0.6
            box.fillColor=QuizPalette.inset
            add(box,NSRect(x:0,y:index==0 ? 93 : 53,width:456,height:index==0 ? 122 : 162),page)
        }
        func row(_ page:Int,_ index:Int,_ title:String,_ control:NSControl){
            let y=182-CGFloat(index)*40
            let label=NSTextField(labelWithString:title)
            label.textColor=QuizPalette.paper
            if index>0{
                let line=NSBox();line.boxType = .separator
                add(line,NSRect(x:14,y:y+32,width:428,height:1),pages[page])
            }
            // Center the text rather than a taller, top-aligned label frame.
            let height:CGFloat=page==1 ? ceil(label.intrinsicContentSize.height) : 20
            add(label,NSRect(x:14,y:y+floor((26-height)/2),width:206,height:height),pages[page])
            let w:CGFloat=control is NSSwitch ? 40 : 220
            control.setAccessibilityLabel(title)
            add(control,NSRect(x:442-w,y:y,width:w,height:26),pages[page])
        }
        func hint(_ page:Int,_ value:String){
            let label=NSTextField(wrappingLabelWithString:value)
            label.textColor = .secondaryLabelColor;label.font = .systemFont(ofSize:12)
            add(label,NSRect(x:7,y:page==0 ? 38 : 0,width:442,height:42),pages[page])
        }
        for picker in [normal,estimate] {
            for seconds in [15,30,45,60,75,90,120] {
                picker.addItem(withTitle:"\(seconds) Sekunden");picker.lastItem?.tag=seconds
            }
        }
        normal.selectItem(withTag:prefs.seconds);estimate.selectItem(withTag:prefs.estimateSeconds)
        for (control,flag) in [(bonus,prefs.enabled),(snow,style.snow),(landscape,style.landscape),
                               (reduce,style.reduce),(automatic,style.automatic),(full,style.fullscreen),(remember,style.remember)] {
            control.state=flag ? .on : .off
        }
        row(0,0,"Wissensfragen",normal);row(0,1,"Schätzfragen",estimate);row(0,2,"Serienbonus",bonus)
        hint(0,"Die Regeln gelten für neue Runden. Beim Fortsetzen bleiben die bisherigen Zeiten und der Serienbonus erhalten.")
        theme.segmentDistribution = .fillEqually;QuizPalette.segments(theme)
        theme.target=self;theme.action = #selector(updateMotion)
        row(1,0,"Szenerie",theme);row(1,1,"Schneefall",snow);row(1,2,"Lebendige Landschaft",landscape);row(1,3,"Bewegung reduzieren",reduce)
        showScenery(prefs.scenery)
        hint(1,"Schneefall ist nur zu Weihnachten verfügbar. Während des Spiels kannst du die Szenerie über die Menüleiste wechseln.")
        reduce.action = #selector(updateMotion);reduce.target=self;updateMotion()
        target.addItem(withTitle:"Automatisch")
        for (i,screen) in screens.enumerated(){
            guard let id=screen.quizID else{continue}
            target.addItem(withTitle:"\(i+1) · "+screen.localizedName)
            target.lastItem?.representedObject=id
            if style.display==id {target.selectItem(at:target.numberOfItems-1)}
        }
        if let id=style.display,target.indexOfSelectedItem==0 {
            target.addItem(withTitle:"Zuletzt gewählt (getrennt)");target.lastItem?.representedObject=id
            target.selectItem(at:target.numberOfItems-1)
        }
        row(2,0,"Bildschirm",target);row(2,1,"Beim App-Start öffnen",automatic)
        row(2,2,"Extern im Vollbild",full);row(2,3,"Bildschirm merken",remember)
        hint(2,"Gilt beim nächsten Öffnen des Beamerfensters. Ohne zweiten Bildschirm öffnet ⌘B ein normales Fenster auf diesem Mac.")
        let line=NSBox();line.boxType = .separator;add(line,NSRect(x:24,y:67,width:456,height:1))
        let cancel=NSButton(title:"Abbrechen",target:self,action:#selector(cancelOperation(_:)))
        let done=NSButton(title:"Speichern",target:self,action:#selector(accept))
        done.bezelColor=QuizPalette.petrol
        cancel.keyEquivalent="\u{1b}";done.keyEquivalent="\r"
        add(cancel,NSRect(x:260,y:16,width:112,height:32));add(done,NSRect(x:372,y:16,width:112,height:32))
        showTab()
    }
    func showScenery(_ scene:Scenery){
        theme.selectedSegment=Scenery.allCases.firstIndex(of:scene)!
        updateMotion()
    }
    @objc func updateMotion(){snow.isEnabled=selectedScene == .christmas && reduce.state != .on}
    @objc func showTab(){
        for (i,v) in pages.enumerated(){v.isHidden=i != tabs.selectedSegment}
        recalculateKeyViewLoop()
    }
    override func cancelOperation(_ sender:Any?){close()}
    @objc func accept(){save?()}
    var displayID:String? {target.selectedItem?.representedObject as? String}
    func apply(to prefs:inout Prefs){
        prefs.sceneryID=selectedScene.rawValue
        prefs.seconds=normal.selectedTag();prefs.estimateSeconds=estimate.selectedTag()
        prefs.enabled=bonus.state == .on
        prefs.presentation=Presentation(snow:snow.state == .on,landscape:landscape.state == .on,reduce:reduce.state == .on,
            automatic:automatic.state == .on,fullscreen:full.state == .on,remember:remember.state == .on,
            display:remember.state == .on ? displayID : nil)
    }
}

extension Controller {
    var otherScreens:[NSScreen] {NSScreen.screens.filter{$0 != (window.screen ?? NSScreen.main)}}
    @objc func settings(){
        guard checkHome(),window.attachedSheet==nil else{return}
        if let open=preferences,open.isVisible {open.makeKeyAndOrderFront(nil);return}
        picker?.close()
        var pending=store.prefs
        if let choice=sessionDisplay {pending.presentation?.display=choice}
        let panel=SettingsWindow(pending,screens:otherScreens)
        preferences=panel
        panel.save={ [weak self,weak panel] in
            guard let self=self,let panel=panel,self.home else{return}
            let before=self.store.prefs
            panel.apply(to:&self.store.prefs)
            do {
                try self.store.refresh()
                self.sessionDisplay=panel.displayID
                panel.close();self.server.broadcast();self.toast("Einstellungen gespeichert")
            } catch {
                self.store.prefs=before;try? self.store.refresh()
                panel.close();self.server.broadcast();self.toast(failure(error))
            }
        }
        panel.setFrameOrigin(NSPoint(x:window.frame.midX-panel.frame.width/2,y:window.frame.midY-panel.frame.height/2))
        if !qa {panel.makeKeyAndOrderFront(nil)}
    }
    @objc func project(){
        if let existing=projector {
            if !qa {
                if existing.isMiniaturized {existing.deminiaturize(nil)}
                existing.orderFront(nil)
                if existing.screen != window.screen {focusHost()}
            }
            return
        }
        let screens=otherScreens,style=store.prefs.appearance
        let remembered=sessionDisplay ?? style.display
        var target=screens.first{remembered != nil && $0.quizID==remembered}
        if screens.count==1 {target=screens.first}
        if !qa && screens.count>1 && target==nil {
            let alert=NSAlert();alert.messageText="Beamer auswählen"
            let menu=NSPopUpButton(frame:NSRect(x:0,y:0,width:290,height:26))
            for (i,s) in screens.enumerated(){menu.addItem(withTitle:"\(i+1) · "+s.localizedName)}
            alert.accessoryView=menu;alert.addButton(withTitle:"Öffnen");alert.addButton(withTitle:"Abbrechen")
            guard alert.runModal() == .alertFirstButtonReturn else{return}
            target=screens[menu.indexOfSelectedItem]
            guard otherScreens.contains(where:{$0==target}) else{return}
        }
        let w=makeWindow(true,on:target ?? window.screen);projector=w
        guard !qa else{return}
        w.orderFront(nil)
        guard let screen=target,screen != window.screen else{w.makeKeyAndOrderFront(nil);return}
        projectionDisplay=screen.quizID
        if let id=screen.quizID,style.remember,(screens.count>1 || remembered==nil) {
            var next=style;next.display=id;store.prefs.presentation=next;sessionDisplay=id
            do {try store.persist()}catch{toast("Bildschirm konnte nicht gespeichert werden.")}
        }
        if style.fullscreen && w.screen==screen {w.toggleFullScreen(nil)}
        focusHost()
    }
    func focusHost(){
        guard !qa,window.attachedSheet==nil else{return}
        window.makeKeyAndOrderFront(nil)
        window.makeFirstResponder(host)
    }
    // Unplugging a projector must never dismiss the host window or touch the game.
    func applicationDidChangeScreenParameters(_ notification:Notification){
        guard let id=projectionDisplay,let screenWindow=projector else{return}
        DispatchQueue.main.asyncAfter(deadline:.now()+0.45){[weak self,weak screenWindow] in
            guard let self=self,let w=screenWindow,w===self.projector,self.projectionDisplay==id,
                  !NSScreen.screens.isEmpty,!NSScreen.screens.contains(where:{$0.quizID==id}) else{return}
            w.close()
            if NSApp.isActive {self.focusHost()}
            self.toast("Beamer getrennt. Die Runde läuft auf dem Mac weiter.")
        }
    }
    func windowDidChangeScreen(_ notification:Notification){
        guard let w=notification.object as? NSWindow,w===projector,
              let s=w.screen,s != window.screen,let id=s.quizID else{return}
        projectionDisplay=id
    }
    func windowDidEnterFullScreen(_ notification:Notification){
        if notification.object as? NSWindow === projector,projector?.screen != window.screen {
            focusHost()
        }
    }
}
