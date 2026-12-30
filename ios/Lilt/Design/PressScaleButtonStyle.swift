import SwiftUI

/// Press depth from the desktop motion layer: tight press, softer release.
struct PressScaleButtonStyle: ButtonStyle {
    var pressedScale: Double = 0.95
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .scaleEffect(reduceMotion ? 1 : (configuration.isPressed ? pressedScale : 1))
            .animation(configuration.isPressed ? Motion.press : Motion.release, value: configuration.isPressed)
    }
}
