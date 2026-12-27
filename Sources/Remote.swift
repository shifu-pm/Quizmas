import AppKit

// The scan code is single-use. Only the Mac can approve the waiting phone.
// A new app process always starts unpaired. No secrets in the library or save files.
final class RemoteLink {
    private var scan:String?,session:String?
    private(set) var expires:Double=0
    private(set) var comparison:String?
    var paired:Bool {session != nil}
    var changed:(()->Void)?
    func invite()->String {
        let code=UUID().uuidString
        scan=code;expires=now()+120000;comparison=nil
        return code
    }
    func request(_ value:String)->Bool {
        guard !paired,now()<expires,scan==value else{return false}
        scan=nil;comparison=String(Int.random(in:1000...9999))
        changed?();return true
    }
    func approve()->String? {
        guard comparison != nil,now()<expires else{return nil}
        comparison=nil
        let key=UUID().uuidString
        session=key;return key
    }
    func accepts(_ key:String)->Bool {session==key}
    func clear(){
        scan=nil;comparison=nil;session=nil;expires=0
    }
}

// Derive a control-only projection directly from the round. Never forward a host view.
struct RemoteState {
    let turn:String,phase:String,paused:Bool,unlock:Double,primary:String
    let data:Object
    init(_ store:Store,_ online:[String]){
        let state=store.state,teams=state["teams"] as? [Object] ?? []
        let p=state["phase"] as? String ?? "start"
        let current=(state["index"] as? Int ?? -1)+1
        let questions=store.active?.questions ?? []
        let connected=teams.filter{online.contains($0["key"] as? String ?? "")}.count
        let ready=teams.filter{ $0["tip"] != nil && !($0["tip"] is NSNull) }.count
        let stopped=state["paused"] as? Bool ?? false
        let stamp=state["turn"] as? String ?? store.turn
        var until=0.0,action="",label=""
        switch p {
        case "lobby":
            if connected>0 && connected==teams.count {action="start"}
            label="Quiz starten"
        case "rules": action="next";label="Erste Frage starten"
        case "question": label=stopped ? "Pausiert" : "Antworten laufen"
        case "reveal","half","finale":
            action="next"
            if p=="reveal",let start=state["revealedAt"] as? Double,questions.indices.contains(current-1) {
                let estimate=questions[current-1]["format"] as? String=="schaetzung"
                until=start+(estimate ? Double(teams.count)*1500+4000 : 3000)
            }
            if current==questions.count {label="Siegerehrung starten"}
            else if p=="reveal" && current==questions.count/2 {label="Zwischenstand zeigen"}
            else if p != "finale" && questions.indices.contains(current) &&
                    questions.firstIndex(where:{$0["format"] as? String=="schaetzung"})==current {label="Zum Finale"}
            else {label=p=="finale" ? "Finale starten" : "Nächste Frage"}
        case "podium":
            label="Zum Start";action="reset"
            if teams.count>1,let at=state["podiumAt"] as? Double {
                let scores=teams.map{$0["points"] as? Int ?? 0}
                let ranks=Set(scores.map{score in 1+scores.filter{$0>score}.count})
                until=at+8000+Double(ranks.filter{$0>2}.count)*3000+(ranks.contains(2) ? 5000 : 0)
            }
        default: label="Lobby am Mac öffnen"
        }
        phase=p;turn=stamp;paused=stopped;unlock=until;primary=action
        var out:Object=["phase":p,"turn":stamp,"paused":stopped,"unlock":until,"primary":action,"label":label,
            "number":current,"total":questions.count,"count":teams.count,"ready":p=="question" ? ready : 0,
            "connected":connected,"now":now(),"scenery":store.prefs.scenery.rawValue]
        if p=="question" {
            out["end"]=state["end"];out["duration"]=state["duration"]
            if stopped {out["left"]=state["left"]}
        }
        data=out
    }
    func command(_ m:Object)throws->Object {
        guard let action=m["action"] as? String,turn==m["turn"] as? String,
              phase != "start",now()>=unlock else{throw Issue("Nicht verfügbar")}
        switch action {
        case "start","next":try require(action==primary)
        case "pause":try require(phase=="question" && (m["paused"] as? Bool)==paused)
        case "repeat":try require(["question","reveal","half","finale"].contains(phase) && m["confirmed"] as? Bool==true)
        case "reset":try require(m["confirmed"] as? Bool==true)
        default:throw Issue("Nicht verfügbar")
        }
        return ["turn":turn,"action":action]
    }
}

final class RemotePanel:NSPanel,NSWindowDelegate {
    let server:Server
    private let titleText=NSTextField(labelWithString:""),hint=NSTextField(wrappingLabelWithString:"")
    private let picture=NSImageView(),digits=NSTextField(labelWithString:"")
    private let done=NSButton(),cancel=NSButton()
    private var timer:Timer?
    init(_ server:Server){
        self.server=server
        super.init(contentRect:NSRect(x:0,y:0,width:386,height:392),styleMask:[.titled,.closable],backing:.buffered,defer:false)
        isReleasedWhenClosed=false;delegate=self;title="Fernbedienung";QuizPalette.style(self)
        func add(_ v:NSView,_ x:Int,_ y:Int,_ w:Int,_ h:Int){
            v.frame=NSRect(x:x,y:y,width:w,height:h);contentView!.addSubview(v)
        }
        for label in [titleText,hint,digits] {label.alignment = .center;label.textColor=QuizPalette.paper}
        titleText.font = .systemFont(ofSize:19,weight:.semibold)
        digits.font = .monospacedDigitSystemFont(ofSize:48,weight:.medium);digits.textColor=QuizPalette.gold
        hint.font = .systemFont(ofSize:13);hint.textColor = .secondaryLabelColor
        add(titleText,10,340,366,28);add(picture,89,119,208,208);add(digits,10,181,366,72)
        add(hint,21,54,344,54)
        cancel.title="Schließen";cancel.target=self;cancel.action = #selector(close);cancel.keyEquivalent="\u{1b}"
        done.target=self;done.action = #selector(confirm);done.bezelColor=QuizPalette.petrol
        add(cancel,60,15,125,32);add(done,192,15,134,32)
        server.remote.changed={ [weak self] in self?.refresh() }
        if !server.remote.paired && (server.onLAN || server.testingRemote) {
            let link=server.address+"/remote#"+server.remote.invite()
            picture.image=qr(link).flatMap{NSImage(data:$0)}
        }
        refresh()
        timer=Timer.scheduledTimer(withTimeInterval:1,repeats:true){[weak self] _ in self?.refresh()}
    }
    func refresh(){
        let remote=server.remote
        done.isHidden=false;picture.isHidden=true;digits.isHidden=false
        if remote.paired {
            titleText.stringValue="Fernbedienung gekoppelt"
            digits.stringValue=server.remoteOnline ? "Online" : "Offline"
            hint.stringValue="Beim Trennen läuft das Quiz am Mac weiter. Zum Wechseln des Handys erst trennen."
            done.title="Trennen"
        } else if !server.onLAN && !server.testingRemote {
            titleText.stringValue="Kein lokales Netzwerk";digits.stringValue="WLAN"
            hint.stringValue="Verbinde den Mac mit dem WLAN und starte Quizmas nach dem Speichern neu."
            done.isHidden=true
        } else if now()>=remote.expires {
            titleText.stringValue="Kopplung abgelaufen";digits.stringValue=""
            hint.stringValue="Schließe dieses Fenster und öffne es für einen neuen Code erneut.";done.isHidden=true
        } else if let number=remote.comparison {
            titleText.stringValue="Stimmt die Zahl überein?";digits.stringValue=number
            hint.stringValue="Nur verbinden, wenn dein Handy dieselbe Zahl anzeigt. Sonst das Fenster schließen."
            done.title="Verbinden"
        } else {
            titleText.stringValue="Mit dem Handy scannen"
            picture.isHidden=false;digits.isHidden=true;done.isHidden=true
            hint.stringValue="Nur für die Spielleitung im selben WLAN.\nNoch \(Int(ceil((remote.expires-now())/1000))) Sekunden gültig."
        }
        cancel.setFrameOrigin(NSPoint(x:done.isHidden ? 131 : 60,y:15))
    }
    @objc func confirm(){
        if server.remote.paired {server.disconnectRemote()}
        else if !server.approveRemote(){refresh();return}
        close()
    }
    func windowWillClose(_ note:Notification){
        timer?.invalidate();server.remote.changed=nil
        if !server.remote.paired {server.disconnectRemote()}
        picture.image=nil
    }
}
extension Controller {
    @objc func remoteSettings(){
        if let panel=remotePanel,panel.isVisible {panel.makeKeyAndOrderFront(nil);return}
        let panel=RemotePanel(server);remotePanel=panel
        if !qa {
            panel.setFrameOrigin(NSPoint(x:window.frame.midX-panel.frame.width/2,y:window.frame.midY-panel.frame.height/2))
            panel.makeKeyAndOrderFront(nil)
        }
    }
}
