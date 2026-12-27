import Foundation
import Network
import CoreImage
import CoreImage.CIFilterBuiltins
import AppKit

private func lanIP()->String? {
    var first:UnsafeMutablePointer<ifaddrs>?
    guard getifaddrs(&first)==0 else{return nil}
    defer {freeifaddrs(first)}
    var all=[String:String]()
    var current=first
    while let node=current {
        let item=node.pointee;current=item.ifa_next
        let name=String(cString:item.ifa_name)
        guard name.hasPrefix("en"),let addr=item.ifa_addr,addr.pointee.sa_family==AF_INET else{continue}
        var value=[CChar](repeating:0,count:Int(NI_MAXHOST))
        if getnameinfo(addr,socklen_t(addr.pointee.sa_len),&value,socklen_t(value.count),nil,0,NI_NUMERICHOST)==0 {
            let ip=String(cString:value)
            if !ip.hasPrefix("169.254.") {all[name]=ip}
        }
    }
    return all.keys.sorted().first.flatMap{all[$0]}
}
func qr(_ text:String)->Data? {
    let g=CIFilter.qrCodeGenerator()
    g.message=Data(text.utf8);g.correctionLevel="M"
    guard let code=g.outputImage else{return nil}
    let img=code.composited(over:CIImage(color:.white).cropped(to:code.extent.insetBy(dx:-4,dy:-4))).transformed(by:CGAffineTransform(scaleX:10,y:10))
    return CIContext().pngRepresentation(of:img,format:.RGBA8,colorSpace:CGColorSpaceCreateDeviceRGB())
}
private class Peer {
    let wire:NWConnection
    var key:String?,last=Date()
    init(_ c:NWConnection){wire=c}
    func send(_ payload:Object) {
        guard let bytes=try? json(payload) else{return}
        let meta=NWProtocolWebSocket.Metadata(opcode:.text)
        wire.send(content:bytes,contentContext:.init(identifier:"quiz",metadata:[meta]),isComplete:true,completion:.contentProcessed{[weak self] e in if e != nil {self?.wire.cancel()}})
    }
}

final class Server {
    let store:Store
    let remote=RemoteLink()
    private weak var handset:Peer?
    private var nextTap=0.0
    var remoteOnline:Bool {remote.paired && handset?.key=="remote"}
    var testingRemote:Bool {
        #if TEST_BUILD
        return true
        #else
        return false
        #endif
    }
    let secret=UUID().uuidString
    let base:String, address:String, onLAN:Bool, web:NWListener, socket:NWListener
    private var root=resources.appendingPathComponent("Web"), assets=[String:Asset]()
    private var peers=[ObjectIdentifier:Peer]()
    private var ready=0, alarm:DispatchWorkItem?, beat:Timer?
    var onReady:(()->Void)?,onError:((String)->Void)?
    var onChange:(()->Void)?
    var online:[String] {peers.values.compactMap{$0.key}.filter{$0 != "remote" && $0 != "pending" && $0 != "denied"}}
    private func sendControls(_ p:Peer,retry:Bool=false) {
        var view=RemoteState(store,online).data
        view["nextTap"]=nextTap
        if retry {view["retry"]=true}
        p.send(view)
    }
    func disconnectRemote(){
        let old=handset;handset=nil;remote.clear()
        old?.send(["ended":true]);old?.wire.cancel()
        remote.changed?()
    }
    func approveRemote()->Bool {
        guard let p=handset,p.key=="pending",let key=remote.approve() else{return false}
        p.key="remote";p.send(["paired":key])
        sendControls(p);return true
    }
    private func acceptRemote(_ p:Peer,_ m:Object){
        if let key=m["session"] as? String,remote.accepts(key) {
            let old=handset;handset=p;p.key="remote";old?.wire.cancel()
            sendControls(p);remote.changed?()
        } else if let code=m["scan"] as? String,remote.request(code),let number=remote.comparison {
            handset=p;p.key="pending";p.send(["comparison":number])
        } else {
            p.key="denied";p.send(["ended":true])
            DispatchQueue.main.asyncAfter(deadline:.now()+1){[weak p] in p?.wire.cancel()}
        }
    }
    private func control(_ p:Peer,_ m:Object){
        guard handset===p,remoteOnline else{p.wire.cancel();return}
        do {
            if try store.expire(){broadcast()}
            let command=try RemoteState(store,online).command(m)
            try require(now()>=nextTap && online.contains("host"))
            nextTap=now()+650
            try store.act(command,key:"host",online:online)
            broadcast()
        } catch {
            sendControls(p,retry:true)
        }
    }
    init(_ store:Store, port:UInt16, local:Bool) throws {
        self.store=store
        let ip=local ? nil : lanIP()
        base="http://127.0.0.1:\(port)"
        address="http://\(ip ?? "127.0.0.1"):\(port)"
        onLAN=ip != nil
        let http=NWParameters.tcp,ws=NWParameters.tcp
        if local {http.requiredInterfaceType = .loopback;ws.requiredInterfaceType = .loopback}
        let opts=NWProtocolWebSocket.Options()
        opts.autoReplyPing=true;opts.maximumMessageSize=8192
        let allowed=[base,address]
        opts.setClientRequestHandler(.main) { _,headers in
            let origin=headers.first{$0.name.lowercased()=="origin"}?.value ?? ""
            return .init(status:allowed.contains(origin) ? .accept : .reject,subprotocol:nil)
        }
        ws.defaultProtocolStack.applicationProtocols.insert(opts,at:0)
        web=try NWListener(using:http,on:NWEndpoint.Port(rawValue:port)!)
        socket=try NWListener(using:ws,on:.any)
        let types=["css":"text/css","js":"text/javascript","jpg":"image/jpeg","woff2":"font/woff2"]
        let sub=try fm.subpathsOfDirectory(atPath:root.path)
        for path in sub {
            guard let mime=types[(path as NSString).pathExtension] else{continue}
            assets["/"+path]=Asset(data:try Data(contentsOf:root.appendingPathComponent(path)),mime:mime)
        }
        if let png=qr(address){assets["/qr.png"]=Asset(data:png,mime:"image/png")}
    }
    func start(){
        web.newConnectionHandler={ [weak self] in self?.http($0) }
        socket.newConnectionHandler={ [weak self] in self?.connect($0) }
        for listener in [web,socket] {
            listener.stateUpdateHandler={ [weak self] state in
                guard let self=self else{return}
                switch state {
                case .ready:
                    self.ready+=1
                    if self.ready==2,let port=self.socket.port,let html=try? String(contentsOf:self.root.appendingPathComponent("index.html"),encoding:.utf8) {
                        self.assets["/"]=Asset(data:Data(html.replacingOccurrences(of:"__WS_PORT__",with:String(port.rawValue)).utf8),mime:"text/html; charset=utf-8")
                        if let page=try? String(contentsOf:self.root.appendingPathComponent("remote.html"),encoding:.utf8){
                            self.assets["/remote"]=Asset(data:Data(page.replacingOccurrences(of:"__WS_PORT__",with:String(port.rawValue)).utf8),mime:"text/html; charset=utf-8")
                        }
                        self.onReady?()
                    }
                case .failed(_):self.onError?("Lokaler Port belegt oder Netzwerk nicht verfügbar. Bitte prüfe, ob Quizmas bereits läuft.")
                default:break
                }
            }
            listener.start(queue:.main)
        }
        beat=Timer.scheduledTimer(withTimeInterval:6,repeats:true){[weak self] _ in
            guard let self=self else{return}
            if self.handset?.key=="pending" && now()>=self.remote.expires {self.disconnectRemote()}
            for p in self.peers.values {
                if Date().timeIntervalSince(p.last)>25 {p.wire.cancel()}
                else {p.send(["ping":true])}
            }
        }
    }
    func stop() {
        beat?.invalidate();alarm?.cancel()
        web.cancel();socket.cancel()
        peers.values.forEach{$0.wire.cancel()}
    }
    private func http(_ c:NWConnection) {
        c.start(queue:.main)
        DispatchQueue.main.asyncAfter(deadline:.now()+10){[weak c] in c?.cancel()}
        func receive(_ data:Data) {
            c.receive(minimumIncompleteLength:1,maximumLength:16384){ [weak self] bytes,_,end,error in
                guard let self=self,error==nil,let bytes=bytes,!bytes.isEmpty,data.count+bytes.count<=32768 else{c.cancel();return}
                let input=data+bytes
                guard let boundary=input.range(of:Data("\r\n\r\n".utf8)) else{if end {c.cancel()} else {receive(input)};return}
                let lines=String(decoding:input[..<boundary.lowerBound],as:UTF8.self).components(separatedBy:"\r\n")
                let req=lines[0].split(separator:" ")
                guard req.count==3,req[0]=="GET",let host=lines.first(where:{$0.lowercased().hasPrefix("host:")}) else{c.cancel();return}
                let origin="http://"+host.dropFirst(5).trimmingCharacters(in:.whitespaces)
                guard [self.base,self.address].contains(origin) else{c.cancel();return}
                let path=String(req[1].prefix(while:{$0 != "?"}))
                var asset=self.assets[path]
                if ["/host","/leinwand"].contains(path),origin==self.base,case let .hostPort(ip,_)=c.endpoint,
                   ip.debugDescription.hasPrefix("127.0.0.1") || ip.debugDescription.hasPrefix("::ffff:127.0.0.1") {asset=self.assets["/"]}
                if let i=self.store.state["index"] as? Int,["question","reveal"].contains(self.store.state["phase"] as? String ?? ""),path=="/motiv/\(i)" {
                    asset=self.store.active?.images[i]
                }
                let body=asset?.data ?? Data()
                let code=asset == nil ? (path=="/favicon.ico" ? "204 No Content" : "404 Not Found") : "200 OK"
                let header="HTTP/1.1 \(code)\r\nConnection: close\r\nContent-Type: \(asset?.mime ?? "text/plain")\r\nContent-Length: \(body.count)\r\nCache-Control: no-store\r\nX-Content-Type-Options: nosniff\r\nContent-Security-Policy: default-src 'self'; connect-src 'self' ws:; img-src 'self' data:; style-src 'self' 'unsafe-inline'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'\r\n\r\n"
                c.send(content:Data(header.utf8)+body,completion:.contentProcessed{_ in c.cancel()})
            }
        }
        receive(Data())
    }
    private func connect(_ c:NWConnection) {
        guard peers.count<32 else {c.cancel();return}
        let id=ObjectIdentifier(c),p=Peer(c)
        peers[id]=p
        c.stateUpdateHandler={ [weak self] state in
            switch state {
            case .failed(_),.cancelled:self?.remove(id)
            default:break
            }
        }
        c.start(queue:.main)
        DispatchQueue.main.asyncAfter(deadline:.now()+8){[weak p] in if p?.key==nil {p?.wire.cancel()}}
        func read(){
            c.receiveMessage { [weak self,weak p] bytes,ctx,_,error in
                guard let self=self,let p=p,error==nil,let bytes=bytes,
                      let meta=ctx?.protocolMetadata(definition:NWProtocolWebSocket.definition) as? NWProtocolWebSocket.Metadata,
                      meta.opcode == .text, let m=try? decode(bytes) as? Object else {c.cancel();return}
                p.last=Date()
                if let key=p.key {
                    if key=="denied" {c.cancel();return}
                    if key=="remote" {
                        if m["pong"]==nil {self.control(p,m)}
                    } else if m["pong"]==nil && key != "screen" && key != "pending" {
                        do {
                            if try self.store.expire() {self.broadcast()}
                            try self.store.act(m,key:key,online:self.online)
                            self.broadcast()
                        } catch {p.send(["error":failure(error)])}
                    }
                } else {
                    guard m["action"] as? String=="hello",let role=m["role"] as? String else {c.cancel();return}
                    if role=="remote" {self.acceptRemote(p,m);read();return}
                    if role=="team",let key=m["key"] as? String,key.count==32,key.allSatisfy({$0.isHexDigit}) {p.key=key}
                    else if ["screen","host"].contains(role),m["ticket"] as? String==self.secret {p.key=role}
                    else {c.cancel();return}
                    self.broadcast()
                }
                read()
            }
        }
        read()
    }
    private func remove(_ id:ObjectIdentifier) {
        guard let p=peers.removeValue(forKey:id),let key=p.key else{return}
        if key=="denied" {return}
        if key=="remote" || key=="pending" {
            if handset===p {
                handset=nil
                if key=="pending" {remote.clear()}
                remote.changed?()
            }
            return
        }
        if key=="host" && !online.contains("host") {try? store.pause()}
        broadcast()
    }
    // A scene change is not a game event. No re-render, timer or turn change.
    func sendScenery(){
        let message:Object=["scenery":store.prefs.scenery.rawValue]
        for p in peers.values where p.key != nil && p.key != "pending" && p.key != "denied" {p.send(message)}
    }
    func broadcast(){
        onChange?()
        alarm?.cancel()
        let list=online
        for p in peers.values {
            guard let key=p.key else{continue}
            if key=="remote" || key=="pending" || key=="denied" {
                if p===handset && key=="remote" {sendControls(p)}
                continue
            }
            do {
                var v=try store.view(key,online:list)
                v["effects"]=store.prefs.appearance.effects
                v["scenery"]=store.prefs.scenery.rawValue
                if ["screen","host"].contains(key){v["lan"]=onLAN;v["address"]=address}
                p.send(v)
            } catch {p.send(["error":failure(error)])}
        }
        if store.state["phase"] as? String=="question",store.state["paused"] as? Bool==false,let end=store.state["end"] as? Double {
            let task=DispatchWorkItem{[weak self] in
                guard let self=self else{return}
                do {_=try self.store.expire();self.broadcast()} catch {self.onError?(failure(error))}
            }
            alarm=task
            DispatchQueue.main.asyncAfter(deadline:.now()+max(0.01,(end-now()+2)/1000),execute:task)
        }
    }
}
