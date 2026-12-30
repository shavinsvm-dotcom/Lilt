import SwiftUI

/// Source label and the ±0.1 s timing offset controls.
struct LyricsHeader: View {
    @Environment(LyricsLoader.self) private var loader

    var body: some View {
        HStack(spacing: 2) {
            Text(loader.state.sourceLabel)
                .font(.caption)
                .foregroundStyle(Theme.muted)
                .lineLimit(1)
            Spacer(minLength: 8)
            if loader.state.isSynced {
                Button("Lyrics 0.1 seconds earlier", systemImage: "minus") {
                    loader.adjustOffset(by: -0.1)
                }
                .labelStyle(.iconOnly)
                .frame(width: 44, height: 40)
                .contentShape(.rect)

                Text(loader.offsetLabel)
                    .font(.caption.monospacedDigit())
                    .foregroundStyle(Theme.muted)
                    .frame(minWidth: 46)

                Button("Lyrics 0.1 seconds later", systemImage: "plus") {
                    loader.adjustOffset(by: 0.1)
                }
                .labelStyle(.iconOnly)
                .frame(width: 44, height: 40)
                .contentShape(.rect)

                if loader.offset != 0 {
                    Button("Reset lyrics timing", systemImage: "arrow.counterclockwise") {
                        loader.resetOffset()
                    }
                    .labelStyle(.iconOnly)
                    .frame(width: 44, height: 40)
                    .contentShape(.rect)
                }
            }
        }
        .font(.footnote.weight(.semibold))
        .foregroundStyle(Theme.muted)
        .buttonStyle(PressScaleButtonStyle(pressedScale: 0.92))
    }
}
