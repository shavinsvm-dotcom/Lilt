import SwiftUI

/// Plain lyrics without timestamps: no auto-scroll, no seek.
struct PlainLyricsView: View {
    let lines: [LyricLine]

    var body: some View {
        ScrollView {
            LazyVStack(alignment: .leading, spacing: 0) {
                ForEach(lines) { line in
                    LyricLineView(text: line.text, isActive: false, inactiveOpacity: 0.8)
                }
            }
            .padding(.horizontal, 4)
            .padding(.vertical, 20)
        }
        .scrollIndicators(.hidden)
        .lyricsEdgeFade()
    }
}
