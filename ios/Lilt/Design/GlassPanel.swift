import SwiftUI

/// Plain-frost glass: a thin material fill with a white hairline edge.
/// Falls back to a solid dark fill when the user turns transparency off.
struct GlassPanel: ViewModifier {
    var cornerRadius: Double = Theme.radius
    @Environment(\.accessibilityReduceTransparency) private var reduceTransparency

    func body(content: Content) -> some View {
        content
            .background {
                RoundedRectangle(cornerRadius: cornerRadius)
                    .fill(reduceTransparency ? AnyShapeStyle(Color(white: 0.09)) : AnyShapeStyle(.ultraThinMaterial))
            }
            .overlay {
                RoundedRectangle(cornerRadius: cornerRadius)
                    .strokeBorder(Theme.hairline, lineWidth: 1)
            }
    }
}

extension View {
    func glassPanel(cornerRadius: Double = Theme.radius) -> some View {
        modifier(GlassPanel(cornerRadius: cornerRadius))
    }
}
