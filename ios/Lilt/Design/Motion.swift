import SwiftUI

/// Spring tokens from the desktop motion layer, expressed as SwiftUI springs.
enum Motion {
    static let smooth = Animation.spring(response: 0.5, dampingFraction: 1.0)
    static let snappy = Animation.spring(response: 0.5, dampingFraction: 0.85)
    static let bouncy = Animation.spring(response: 0.5, dampingFraction: 0.70)
    static let quick = Animation.spring(response: 0.32, dampingFraction: 1.0)
    static let press = Animation.spring(response: 0.14, dampingFraction: 1.0)
    static let release = Animation.spring(response: 0.35, dampingFraction: 0.65)
    static let fade = Animation.easeInOut(duration: 0.24)
    static let lyricsOpacity = Animation.easeInOut(duration: 0.32)
}
