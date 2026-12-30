import SwiftUI

/// Soft top and bottom fade for the lyrics viewport. Replaces the desktop
/// app's blurred fog strips with a mask, so no extra blur layer is needed.
struct LyricsEdgeFade: ViewModifier {
    func body(content: Content) -> some View {
        content.mask {
            LinearGradient(
                stops: [
                    .init(color: .clear, location: 0),
                    .init(color: .black, location: 0.12),
                    .init(color: .black, location: 0.86),
                    .init(color: .clear, location: 1),
                ],
                startPoint: .top,
                endPoint: .bottom
            )
        }
    }
}

extension View {
    func lyricsEdgeFade() -> some View {
        modifier(LyricsEdgeFade())
    }
}
