import AppKit

// A sheet owns its controls for its lifetime. Nothing is committed by dismissing it.
final class QuizSheet:NSPanel,NSTextFieldDelegate {
    let topic=NSTextField(),count=NSTextField(),difficulty=NSPopUpButton(),audience=NSPopUpButton()
    let pictures=NSSwitch(),finale=NSSwitch()
    let amount=NSSegmentedControl(labels:["10","25","50","Eigene"],trackingMode:.selectOne,target:nil,action:nil)
    let hint=NSTextField(labelWithString:""),done=NSButton()
    let notesBox=NSTextView.scrollableTextView()
    var notes:NSTextView {notesBox.documentView as! NSTextView}
    let prefs:Prefs
    init(_ prefs:Prefs){
        self.prefs=prefs
        let height:CGFloat=520
        super.init(contentRect:NSRect(x:0,y:0,width:492,height:height),styleMask:[.titled],backing:.buffered,defer:false)
        QuizPalette.style(self)
        isReleasedWhenClosed=false
        let root=contentView!
        func add(_ v:NSView,_ x:CGFloat,_ top:CGFloat,_ w:CGFloat,_ h:CGFloat) {
            v.frame=NSRect(x:x,y:height-top-h,width:w,height:h);root.addSubview(v)
        }
        func row(_ label:String,_ view:NSControl,_ y:CGFloat,_ width:CGFloat=283) {
            let text=NSTextField(labelWithString:label)
            text.alignment = .right;text.textColor=QuizPalette.paper
            add(text,18,y+4,146,21);add(view,178,y,width,26)
            view.setAccessibilityLabel(label)
        }
        let title=NSTextField(labelWithString:"Fragesatz generieren")
        title.textColor=QuizPalette.paper
        title.font = .systemFont(ofSize:20,weight:.semibold)
        add(title,26,20,440,28)
        let sub=NSTextField(wrappingLabelWithString:"Kopiere den Rechercheauftrag in einen KI-Chat deiner Wahl. Die fertige ZIP kannst du anschließend importieren.")
        sub.textColor = .secondaryLabelColor;add(sub,26,54,442,38)
        topic.placeholderString="Allgemeinwissen";topic.delegate=self
        row("Thema",topic,104);initialFirstResponder=topic
        QuizPalette.segments(amount)
        amount.selectedSegment=2;amount.target=self;amount.action=#selector(preset)
        row("Fragen",amount,143,206)
        count.stringValue="50";count.delegate=self;count.alignment = .center
        count.setAccessibilityLabel("Eigene Fragenzahl");add(count,392,144,68,24)
        hint.font = .systemFont(ofSize:12);add(hint,180,174,283,19)
        difficulty.addItems(withTitles:["Gemischt","Leicht","Mittel","Anspruchsvoll"])
        audience.addItems(withTitles:["Generationsübergreifend","Kinder","Jugendliche","Erwachsene"])
        row("Schwierigkeit",difficulty,201);row("Zielgruppe",audience,237)
        pictures.state = .on;finale.state = .on
        row("Bildfragen",pictures,277,40)
        let finalLabel=NSTextField(labelWithString:"Schätzfinale")
        finalLabel.textColor=QuizPalette.paper
        finalLabel.alignment = .right;add(finalLabel,285,281,120,21)
        finale.setAccessibilityLabel("Schätzfinale");add(finale,419,277,40,26)
        finale.target=self;finale.action=#selector(updateHint)
        let label=NSTextField(labelWithString:"Eigene Anmerkungen (optional)")
        label.textColor=QuizPalette.paper
        label.font = .systemFont(ofSize:13,weight:.medium);add(label,26,320,207,20)
        let priority=NSTextField(labelWithString:"Vorrang vor Voreinstellungen")
        priority.font = .systemFont(ofSize:12);priority.textColor = .secondaryLabelColor
        priority.alignment = .right;add(priority,232,321,233,20)
        notesBox.borderType = .bezelBorder;notesBox.autohidesScrollers=true
        notesBox.hasVerticalScroller=true;notesBox.hasHorizontalScroller=false
        add(notesBox,26,345,438,88)
        notes.isRichText=false;notes.importsGraphics=false;notes.allowsUndo=true
        notes.font = .systemFont(ofSize:13);notes.textContainerInset=NSSize(width:4,height:6)
        notes.isAutomaticQuoteSubstitutionEnabled=false;notes.isAutomaticDashSubstitutionEnabled=false
        notes.setAccessibilityLabel("Eigene Anmerkungen, optional, haben Vorrang vor den Voreinstellungen")
        let divider=NSBox();divider.boxType = .separator;add(divider,26,height-68,440,1)
        let cancel=NSButton(title:"Abbrechen",target:self,action:#selector(dismissSheet))
        cancel.keyEquivalent="\u{1b}";cancel.bezelStyle = .rounded
        done.title="Rechercheauftrag kopieren"
        done.bezelColor=QuizPalette.petrol
        done.bezelStyle = .rounded;done.target=self;done.action=#selector(accept);done.keyEquivalent="\r"
        let w:CGFloat=215
        add(cancel,360-w,height-50,106,32);add(done,470-w,height-50,w,32)
        updateHint()
    }
    var request:Object {
        ["count":Int(count.stringValue) ?? 0,"topic":topic.stringValue,"level":difficulty.titleOfSelectedItem ?? "",
         "audience":audience.titleOfSelectedItem ?? "","pictures":pictures.state == .on,"final":finale.state == .on,
         "notes":notes.string]
    }
    @objc func preset(){
        if amount.selectedSegment==3 {count.selectText(nil);return}
        count.stringValue=amount.label(forSegment:amount.selectedSegment) ?? "";updateHint()
    }
    func controlTextDidChange(_ note:Notification){
        if note.object as? NSTextField === count {amount.selectedSegment=3}
        updateHint()
    }
    @objc func updateHint(){
        let n=Int(count.stringValue) ?? 0
        done.isEnabled=(2...500).contains(n) && topic.stringValue.count<=100
        guard done.isEnabled else {
            hint.stringValue=topic.stringValue.count>100 ? "Thema auf 100 Zeichen kürzen" : "Bitte 2 bis 500 Fragen wählen"
            hint.textColor = .systemOrange;return
        }
        let e=finale.state == .on ? max(1,Int((Double(n)*0.16).rounded())) : 0
        let minutes=max(2,Int((Double((n-e)*prefs.seconds+e*prefs.estimateSeconds+n*25)/60).rounded()))
        hint.textColor = .secondaryLabelColor
        hint.stringValue="Ca. \(minutes) Min."+(e==0 ? "" : " · \(e) "+(e==1 ? "Schätzfrage" : "Schätzfragen"))
        pictures.isEnabled=n-e>1
        if !pictures.isEnabled {pictures.state = .off}
    }
    @objc func dismissSheet(){sheetParent?.endSheet(self,returnCode:.cancel)}
    @objc func accept(){
        guard done.isEnabled else{return}
        sheetParent?.endSheet(self,returnCode:.OK)
    }
}

extension Controller {
    @objc func generate(){
        guard checkHome(),window.attachedSheet==nil else{return}
        picker?.close()
        let panel=QuizSheet(store.prefs)
        window.beginSheet(panel){[weak self] response in
            guard let self=self,response == .OK,self.home else{return}
            self.copyBrief(panel.request)
        }
    }
}
