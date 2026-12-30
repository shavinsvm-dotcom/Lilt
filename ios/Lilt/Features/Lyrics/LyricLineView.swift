import SwiftUI

/// One lyric line in the desktop app's serif style: 27 pt semibold, tight
/// tracking, a 2 × 25 pt capsule beside the active line, fades between lines.
struct LyricLineView: View {
    let text: String
    let isActive: Bool
    var inactiveOpacity: Double = 0.38
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    var body: some View {
        HStack(alignment: .top, spacing: 10) {
            Capsule()
                .fill(Color.white)
                .frame(width: 2, height: 25)
                .scaleEffect(x: 1, y: isActive ? 1 : 0, anchor: .top)
                .opacity(isActive ? 1 : 0)
                .padding(.top, 12)
                .accessibilityHidden(true)
            Text(text)
                .font(.system(size: 27, weight: .semibold, design: .serif))
                .tracking(-0.35)
                .lineSpacing(6)
                .foregroundStyle(Theme.ink)
                .multilineTextAlignment(.leading)
                .frame(maxWidth: .infinity, alignment: .leading)
                .scaleEffect(isActive ? 1.05 : 1, anchor: .leading)
                .opacity(isActive ? 1 : inactiveOpacity)
        }
        .padding(.vertical, 8)
        .animation(
            reduceMotion ? Motion.lyricsOpacity : (isActive ? Motion.bouncy : Motion.smooth),
            value: isActive
        )
        .accessibilityElement(children: .combine)
    }
}
