import AppKit
let destination=URL(fileURLWithPath:CommandLine.arguments[1])
let canvas=NSImage(size:NSSize(width:1024,height:1024))
canvas.lockFocus()
func color(_ hex:Int)->NSColor {
    NSColor(srgbRed:CGFloat(hex>>16)/255,green:CGFloat((hex>>8)&255)/255,blue:CGFloat(hex&255)/255,alpha:1)
}
// Enamel tile, raised champagne monogram and a single hand-drawn punctuation mark.
func gradient(_ values:[Int])->NSGradient { NSGradient(colors:values.map(color))! }
func lift(_ dy:CGFloat,_ blur:CGFloat,_ alpha:CGFloat,_ draw:()->Void){
    NSGraphicsContext.saveGraphicsState()
    let s=NSShadow();s.shadowColor=color(0x010e1b).withAlphaComponent(alpha)
    s.shadowBlurRadius=blur;s.shadowOffset=NSSize(width:0,height:dy);s.set()
    draw();NSGraphicsContext.restoreGraphicsState()
}
func tile(_ inset:CGFloat)->NSBezierPath{
    let frame=NSRect(x:96,y:96,width:832,height:832).insetBy(dx:inset,dy:inset)
    return NSBezierPath(roundedRect:frame,xRadius:188-inset * 0.78,yRadius:188-inset * 0.78)
}
let shape=tile(0)
lift(-10,19,0.31){color(0x101933).setFill();shape.fill()}
gradient([0x69bfb7,0x0a6b6a,0x0a434e,0x0e263d,0x07152b]).draw(in:shape,angle:-54)
NSGraphicsContext.saveGraphicsState();shape.addClip()
NSGradient(starting:color(0x49c5ad).withAlphaComponent(0.34),ending:.clear)!.draw(fromCenter:.init(x:338,y:726),radius:0,toCenter:.init(x:338,y:726),radius:486,options:[])
let bevel=tile(4);bevel.lineWidth=8;color(0xb5fff1).withAlphaComponent(0.24).setStroke();bevel.stroke()
let inner=tile(12);inner.lineWidth=8;color(0x06192e).withAlphaComponent(0.12).setStroke();inner.stroke()
NSGraphicsContext.restoreGraphicsState()
let foil=gradient([0xffedb0,0xfff9dc,0xf9d389,0xe3a758,0xffe7a7])
let ring=NSBezierPath();ring.windingRule = .evenOdd
ring.appendOval(in:NSRect(x:208,y:256,width:574,height:574))
ring.appendOval(in:NSRect(x:294,y:342,width:402,height:402))
func metal(_ p:NSBezierPath,_ angle:CGFloat){
    lift(-13,13,0.5){color(0x95542a).setFill();p.fill()}
    NSGraphicsContext.saveGraphicsState()
    let move=NSAffineTransform();move.translateX(by:0,yBy:5);move.concat()
    foil.draw(in:p,angle:angle)
    p.lineWidth=3;color(0xfff3ca).withAlphaComponent(0.68).setStroke();p.stroke()
    NSGraphicsContext.restoreGraphicsState()
}
metal(ring,-66)
let tail=NSBezierPath()
tail.move(to:.init(x:476,y:324))
tail.curve(to:.init(x:831,y:291),controlPoint1:.init(x:610,y:405),controlPoint2:.init(x:691,y:152))
tail.curve(to:.init(x:476,y:324),controlPoint1:.init(x:718,y:60),controlPoint2:.init(x:578,y:333))
tail.close();metal(tail,-50)
let hook=NSBezierPath()
hook.move(to:.init(x:411,y:605))
hook.curve(to:.init(x:580,y:612),controlPoint1:.init(x:425,y:692),controlPoint2:.init(x:576,y:693))
hook.curve(to:.init(x:494,y:517),controlPoint1:.init(x:584,y:549),controlPoint2:.init(x:494,y:563))
hook.lineWidth=56;hook.lineCapStyle = .round
lift(-7,7,0.42){color(0xfff9dd).setStroke();hook.stroke()}
let spark=NSBezierPath()
spark.move(to:.init(x:494,y:485))
for (x,y,u,v,a,b) in [(548,431,504,447,510,441),(494,377,510,421,504,415),(440,431,484,415,478,421),(494,485,478,441,484,447)] {
    spark.curve(to:.init(x:x,y:y),controlPoint1:.init(x:u,y:v),controlPoint2:.init(x:a,y:b))
}
spark.close();foil.draw(in:spark,angle:-65)
canvas.unlockFocus()
let image=NSBitmapImageRep(data:canvas.tiffRepresentation!)!.cgImage!
for n in [16,32,128,256,512] {
    for factor in [1,2] {
        let pixels=n*factor
        let rep=NSBitmapImageRep(bitmapDataPlanes:nil,pixelsWide:pixels,pixelsHigh:pixels,bitsPerSample:8,samplesPerPixel:4,hasAlpha:true,isPlanar:false,colorSpaceName:.deviceRGB,bytesPerRow:0,bitsPerPixel:0)!
        let ctx=NSGraphicsContext(bitmapImageRep:rep)!.cgContext
        ctx.interpolationQuality = .high
        ctx.draw(image,in:CGRect(x:0,y:0,width:pixels,height:pixels))
        let filename="icon_\(n)x\(n)"+(factor==2 ? "@2x" : "")+".png"
        try rep.representation(using:.png,properties:[:])!.write(to:destination.appendingPathComponent(filename))
    }
}
