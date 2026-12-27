import AppKit

// Shared by both scenes. Keep AppKit in charge of focus rings, disabled states,
// switch rendering and the user's explicit system accent preference.
enum QuizPalette {
    private static func rgb(_ value:Int)->NSColor {
        NSColor(srgbRed:CGFloat(value >> 16)/255,
                green:CGFloat((value >> 8) & 255)/255,blue:CGFloat(value & 255)/255,alpha:1)
    }
    static let gold=rgb(0xe9ca8e), paper=rgb(0xf5f1e8), mint=rgb(0x8ec9b4)
    static let graphite=rgb(0x505659), panel=rgb(0x202629), inset=rgb(0x2a3033)
    static let petrol=NSColor(named:"AccentColor") ?? rgb(0x287d76)

    static func style(_ window:NSWindow) {
        window.appearance=NSAppearance(named:.darkAqua)
        window.backgroundColor=panel
    }
    static func segments(_ control:NSSegmentedControl) {
        control.segmentStyle = .rounded
        control.selectedSegmentBezelColor=graphite
    }
}
