import AppKit
import WebKit
import UniformTypeIdentifiers

extension UTType {
    static let quizmas=UTType(exportedAs:"local.quizmas.quiz",conformingTo:.zip)
}

extension Controller:NSToolbarDelegate,NSMenuItemValidation {
    func configureToolbar(){
        let bar=NSToolbar(identifier:"Spielleitung")
        bar.delegate=self
        bar.displayMode = .iconOnly
        window.toolbarStyle = .unified
        window.toolbar=bar
        refreshToolbar()
    }
    var phase:String {store.state["phase"] as? String ?? "start"}
    var buttons:[NSToolbarItem.Identifier] {
        var items:[NSToolbarItem.Identifier]=[.flexibleSpace]
        if home {items.append(.init("settings"))}
        else if phase != "podium" {
            items.append(.init("reset"))
            if phase=="question" {items.append(.init("pause"))}
        }
        items.append(.init("project"))
        return items
    }
    func toolbarDefaultItemIdentifiers(_ toolbar:NSToolbar)->[NSToolbarItem.Identifier] {buttons}
    func toolbarAllowedItemIdentifiers(_ toolbar:NSToolbar)->[NSToolbarItem.Identifier] {
        [.flexibleSpace,.init("settings"),.init("reset"),.init("pause"),.init("project")]
    }
    func toolbar(_ toolbar:NSToolbar,itemForItemIdentifier id:NSToolbarItem.Identifier,willBeInsertedIntoToolbar flag:Bool)->NSToolbarItem? {
        let item=NSToolbarItem(itemIdentifier:id)
        let symbol:String
        item.target=self
        switch id.rawValue {
        case "settings":item.label="Einstellungen";symbol="gearshape";item.action=#selector(settings)
        case "project":item.label="Beamer öffnen";symbol="display";item.action=#selector(project)
        case "reset":item.label="Zurück zum Start";symbol="house";item.action=#selector(runControl(_:))
        case "pause":
            let paused=store.state["paused"] as? Bool==true
            item.label=paused ? "Fortsetzen" : "Pause";symbol=paused ? "play.fill" : "pause.fill"
            item.action=#selector(runControl(_:))
        default:return nil
        }
        item.toolTip=item.label
        item.image=NSImage(systemSymbolName:symbol,accessibilityDescription:item.label)
        return item
    }
    func refreshToolbar(){
        guard let bar=window?.toolbar else{return}
        let teams=store.state["teams"] as? [Object] ?? []
        let connected=teams.filter{server.online.contains($0["key"] as? String ?? "")}.count
        let missing=teams.count-connected
        let status=home ? (server.onLAN ? "Lokales Netzwerk" : "Nur auf diesem Mac") :
            (missing>0 ? (missing==1 ? "1 Team offline" : "\(missing) Teams offline") :
                (teams.isEmpty ? "Lobby" : connected==1 ? "1 Team verbunden" : "\(connected) Teams verbunden"))
        if window.subtitle != status {window.subtitle=status}
        let key=phase+String(store.state["paused"] as? Bool==true)
        if key != toolbarState {
            toolbarState=key
            if !home {picker?.close();preferences?.close()}
            if bar.items.map({$0.itemIdentifier}) != buttons || phase=="question" {
                while !bar.items.isEmpty {bar.removeItem(at:0)}
                for id in buttons {bar.insertItem(withItemIdentifier:id,at:bar.items.count)}
            }
        }
    }
    @objc func runControl(_ sender:NSToolbarItem){
        guard let view=host else{return}
        window.makeFirstResponder(view)
        view.callAsyncJavaScript("hostControl(command)",arguments:["command":sender.itemIdentifier.rawValue],in:nil,in:.page,completionHandler:nil)
    }
    @objc func selectScenery(_ item:NSMenuItem){
        guard let value=item.representedObject as? String,let scene=Scenery(rawValue:value) else{return}
        // Explicitly choosing the current scene also resets a pending settings selection.
        if scene == store.prefs.scenery {preferences?.showScenery(scene);return}
        let old=store.prefs.sceneryID
        store.prefs.sceneryID=value
        do {try store.persist()} catch {
            store.prefs.sceneryID=old
            toast("Szenerie konnte nicht gespeichert werden.")
            return
        }
        preferences?.showScenery(scene)
        server.sendScenery()
    }
    func validateMenuItem(_ item:NSMenuItem)->Bool {
        if item.action == #selector(remoteSettings) {
            item.title=server.remote.paired ? "Fernbedienung verwalten …" : "Fernbedienung verbinden …"
            return true
        }
        if item.action == #selector(selectScenery(_:)) {
            item.state=(item.representedObject as? String)==store.prefs.scenery.rawValue ? .on : .off
            return true
        }
        if item.action == #selector(project) {return true}
        if item.action == #selector(undoRemoval) {return home && store.removed != nil}
        if item.action == #selector(sharePack) {return home && !store.selected.isEmpty}
        return home
    }
    func actions(for id:String?=nil)->NSMenu {
        let menu=NSMenu()
        func add(_ title:String,_ key:String,_ icon:String) {
            let item=menu.addItem(withTitle:title,action:#selector(menuAction(_:)),keyEquivalent:"")
            item.target=self;item.representedObject=id;item.identifier = .init(key)
            item.image=NSImage(systemSymbolName:icon,accessibilityDescription:nil)
        }
        if id==nil {
            add("ZIP importieren","import","square.and.arrow.down")
            add("Fragesatz generieren","generate","sparkles")
        } else {
            add("Umbenennen","rename","pencil")
            add("ZIP exportieren","export","square.and.arrow.up")
            menu.addItem(.separator())
            add("Entfernen","remove","trash")
        }
        return menu
    }
    @objc func menuAction(_ sender:NSMenuItem) {
        let id=sender.representedObject as? String,command=sender.identifier?.rawValue
        picker?.close()
        DispatchQueue.main.async { [weak self] in
            guard let self=self,self.home else{return}
            if command=="import" {self.choose();return}
            if command=="generate" {self.generate();return}
            guard let id=id,self.store.prefs.ids.contains(id) else{return}
            switch command {
            case "rename":self.renameQuiz(id)
            case "export":self.exportQuiz(id)
            case "remove":self.removeQuiz(id)
            default:break
            }
        }
    }
    func showMenu(_ request:Object) {
        guard let view=host,let x=request["x"] as? Double,let y=request["y"] as? Double,
              let width=request["w"] as? Double,let height=request["h"] as? Double else{return}
        let r=NSRect(x:x,y:view.isFlipped ? y : view.bounds.height-y-height,width:width,height:height)
        guard view.bounds.intersects(r) else{return}
        if request["action"] as? String=="menu" {
            actions().popUp(positioning:nil,at:NSPoint(x:r.minX,y:view.isFlipped ? r.maxY+4 : r.minY-4),in:view)
            return
        }
        guard !store.items.isEmpty else{return}
        if let old=picker,old.isShown {old.close();return}
        let pop=NSPopover(),list=PackPicker()
        list.owner=self
        list.build(width:max(446,min(574,width+54)))
        pop.contentViewController=list;pop.behavior = .transient
        pop.appearance=window.appearance;pop.delegate=list
        picker=pop
        #if TEST_BUILD
        if qa {return}
        #endif
        pop.show(relativeTo:r,of:view,preferredEdge:view.isFlipped ? .maxY : .minY)
        list.focusCurrent()
    }
}

private final class ListCanvas:NSView {override var isFlipped:Bool {true}}

private final class RowButton:NSButton {
    override func rightMouseDown(with event:NSEvent){superview?.rightMouseDown(with:event)}
    override func mouseDown(with event:NSEvent){
        if event.modifierFlags.contains(.control) {rightMouseDown(with:event)}
        else {super.mouseDown(with:event)}
    }
}

private final class PackRow:NSView {
    let choose=RowButton(),more=RowButton()
    private var selected=false
    var select:(()->Void)?
    var changed:(()->Void)?
    override var isFlipped:Bool {true}
    override func mouseEntered(with event:NSEvent){changed?()}
    override func rightMouseDown(with event:NSEvent){
        changed?()
        if let menu=menu {NSMenu.popUpContextMenu(menu,with:event,for:self)}
    }
    @objc func activate(){select?()}
    @objc func manage(){changed?();menu?.popUp(positioning:nil,at:NSPoint(x:more.frame.minX,y:more.frame.maxY),in:self)}
    func highlight(_ active:Bool) {
        // Selection persists while the pointer or keyboard moves to another row.
        let fill=selected ? QuizPalette.gold.withAlphaComponent(active ? 0.18 : 0.11)
                          : QuizPalette.paper.withAlphaComponent(active ? 0.085 : 0)
        layer?.backgroundColor=fill.cgColor
        more.alphaValue=active ? 1 : 0
    }
    func configure(_ item:Object,_ current:Bool,_ prefs:Prefs) {
        selected=current
        wantsLayer=true;layer?.cornerRadius=9;layer?.cornerCurve = .continuous
        addTrackingArea(NSTrackingArea(rect:bounds,options:[.mouseEnteredAndExited,.activeInActiveApp,.inVisibleRect],owner:self,userInfo:nil))
        let w=bounds.width,name=item["name"] as? String ?? ""
        let n=item["total"] as? Int ?? 0,e=item["estimates"] as? Int ?? 0
        let mins=max(2,Int((Double((n-e)*prefs.seconds+e*prefs.estimateSeconds+n*25)/60).rounded()))
        let status=item["status"] as? String ?? "new"
        let state=["new":"Neu","paused":"Pausiert","done":"Gespielt"][status] ?? ""
        let detail=item["detail"] as? String ?? "\(n) Fragen · ca. \(mins) Min."
        if let progress=item["progress"] as? Double,progress>0 {
            let line=NSView(frame:NSRect(x:31,y:52,width:(w-165)*min(1,progress/100),height:2))
            line.wantsLayer=true;line.layer?.cornerRadius=1
            line.layer?.backgroundColor=QuizPalette.gold.withAlphaComponent(0.75).cgColor
            addSubview(line)
        }
        func text(_ value:String,_ x:CGFloat,_ y:CGFloat,_ width:CGFloat,_ title:Bool=false){
            let label=NSTextField(labelWithString:value)
            label.font = .systemFont(ofSize:title ? 14 : 12,weight:title ? .medium : .regular)
            label.textColor=title ? QuizPalette.paper : .secondaryLabelColor
            label.frame=NSRect(x:x,y:y,width:width,height:19)
            label.lineBreakMode = .byTruncatingTail;addSubview(label)
        }
        if current {
            let mark=NSImageView(image:NSImage(systemSymbolName:"checkmark",accessibilityDescription:"Ausgewählt")!)
            mark.frame=NSRect(x:8,y:19,width:16,height:16);mark.contentTintColor=QuizPalette.gold;addSubview(mark)
        }
        text(name,31,8,w-157,true);text(detail,31,29,w-157);text(state,w-102,19,65)
        let dot=NSView(frame:NSRect(x:w-114,y:23,width:7,height:7))
        dot.wantsLayer=true;dot.layer?.cornerRadius=3.5
        dot.layer?.backgroundColor=(status=="paused" ? QuizPalette.gold : status=="new" ? QuizPalette.mint : QuizPalette.paper.withAlphaComponent(0.55)).cgColor
        addSubview(dot)
        choose.frame=NSRect(x:0,y:0,width:w,height:54);choose.title="";choose.isBordered=false
        choose.toolTip=name+" · "+detail
        choose.setAccessibilitySelected(current)
        choose.target=self;choose.action=#selector(activate);choose.setAccessibilityLabel(name+", "+detail+", "+state)
        addSubview(choose)
        more.frame=NSRect(x:w-36,y:11,width:32,height:32);more.isBordered=false
        more.title="";more.imagePosition = .imageOnly;more.contentTintColor=QuizPalette.paper
        more.image=NSImage(systemSymbolName:"ellipsis",accessibilityDescription:"Verwalten")
        more.setAccessibilityLabel(name+" verwalten");more.target=self;more.action=#selector(manage)
        addSubview(more);highlight(current)
    }
}

final class PackPicker:NSViewController,NSSearchFieldDelegate,NSPopoverDelegate {
    weak var owner:Controller?
    private let search=NSSearchField(),scroll=NSScrollView(),canvas=ListCanvas()
    private var rows=[PackRow](),index=0,monitor:Any?
    var rowCount:Int {rows.count}
    func build(width:CGFloat){
        guard let store=owner?.store else{return}
        let top:CGFloat=store.items.count>=6 ? 45 : 8
        let height=CGFloat(min(store.items.count,5))*59
        let surface=NSVisualEffectView(frame:NSRect(x:0,y:0,width:width,height:height+top+8))
        surface.material = .popover;surface.appearance=NSAppearance(named:.darkAqua)
        view=surface;preferredContentSize=surface.frame.size
        if top>8 {
            search.frame=NSRect(x:12,y:height+15,width:width-24,height:24)
            search.placeholderString="Fragesätze suchen";search.delegate=self;surface.addSubview(search)
        }
        scroll.frame=NSRect(x:8,y:8,width:width-16,height:height);scroll.drawsBackground=false
        scroll.hasVerticalScroller=true;scroll.autohidesScrollers=true;scroll.scrollerStyle = .overlay
        surface.addSubview(scroll);scroll.documentView=canvas
        filter("")
    }
    func filter(_ query:String) {
        guard let owner=owner,let store=owner.store else{return}
        let matches=store.items.filter{query.isEmpty || ($0["name"] as? String ?? "").localizedCaseInsensitiveContains(query)}
        rows=[];canvas.subviews=[];index=0
        let w=scroll.contentSize.width
        canvas.frame=NSRect(x:0,y:0,width:w,height:max(59,CGFloat(matches.count)*59))
        if matches.isEmpty {
            let empty=NSTextField(labelWithString:"Keine Treffer");empty.textColor = .secondaryLabelColor
            empty.frame=NSRect(x:12,y:17,width:w-24,height:24);canvas.addSubview(empty)
        }
        for (i,item) in matches.enumerated() {
            guard let id=item["id"] as? String else{continue}
            let row=PackRow(frame:NSRect(x:0,y:CGFloat(i)*59,width:w,height:57))
            row.configure(item,id==store.selected,store.prefs)
            row.menu=owner.actions(for:id)
            row.changed={ [weak self] in self?.move(i) }
            row.select={ [weak owner] in
                guard let owner=owner,owner.home else{return}
                owner.picker?.close()
                if store.selected != id {
                    owner.host?.callAsyncJavaScript("choosePack(id)",arguments:["id":id],in:nil,in:.page,completionHandler:nil)
                }
            }
            canvas.addSubview(row);rows.append(row)
            if id==store.selected {index=i}
        }
        move(index,scrollTo:true)
    }
    func controlTextDidChange(_ note:Notification){filter(search.stringValue)}
    private func move(_ to:Int,scrollTo:Bool=false) {
        guard !rows.isEmpty else{return}
        index=max(0,min(rows.count-1,to))
        for (i,row) in rows.enumerated(){row.highlight(i==index)}
        if scrollTo {canvas.scrollToVisible(rows[index].frame)}
    }
    func focusCurrent(){
        move(index,scrollTo:true)
        if search.superview != nil {view.window?.makeFirstResponder(search)}
        monitor=NSEvent.addLocalMonitorForEvents(matching:.keyDown){[weak self] event in
            guard let self=self,event.window===self.view.window else{return event}
            switch event.keyCode {
            case 53:self.owner?.picker?.close()
            case 125:self.move(self.index+1,scrollTo:true)
            case 126:self.move(self.index-1,scrollTo:true)
            case 36,76:if !self.rows.isEmpty {self.rows[self.index].activate()}
            case 124:
                if self.search.currentEditor() != nil && !self.search.stringValue.isEmpty && !event.modifierFlags.contains(.option){return event}
                if !self.rows.isEmpty {self.rows[self.index].manage()}
            default:return event
            }
            return nil
        }
    }
    func popoverDidClose(_ notification:Notification) {
        if let monitor=monitor {NSEvent.removeMonitor(monitor);self.monitor=nil}
        if let owner=owner,owner.picker===notification.object as? NSPopover {
            owner.picker=nil;owner.window.makeFirstResponder(owner.host)
            owner.host?.evaluateJavaScript("pickerClosed()",completionHandler:nil)
        }
    }
    deinit {if let monitor=monitor {NSEvent.removeMonitor(monitor)}}
}
