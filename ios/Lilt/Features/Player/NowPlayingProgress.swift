import SwiftUI

/// Scrubber with elapsed and total time. While the user drags, the slider value
/// lives in local state; the seek happens when the drag ends.
struct NowPlayingProgress: View {
    @Environment(PlaybackController.self) private var player
    @State private var scrubTime: Double?

    var body: some View {
        let total = max(player.duration, 0.1)
        let shown = min(max(scrubTime ?? player.currentTime, 0), total)
        VStack(spacing: 4) {
            Slider(
                value: Binding(
                    get: { shown },
                    set: { scrubTime = $0 }
                ),
                in: 0...total
            ) { isEditing in
                if !isEditing {
                    if let scrubTime { player.seek(to: scrubTime) }
                    scrubTime = nil
                }
            }
            .tint(.white)
            .accessibilityLabel("Playback position")

            HStack {
                Text(Self.timeText(shown))
                Spacer()
                Text(Self.timeText(total))
            }
            .font(.caption.monospacedDigit())
            .foregroundStyle(Theme.muted)
        }
    }

    private static func timeText(_ seconds: Double) -> String {
        let total = max(0, Int(seconds.rounded(.down)))
        let remainder = total % 60
        let pad = remainder < 10 ? "0\(remainder)" : "\(remainder)"
        return "\(total / 60):\(pad)"
    }
}
