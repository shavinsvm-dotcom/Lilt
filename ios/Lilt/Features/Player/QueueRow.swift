import SwiftUI

struct QueueRow: View {
    let track: Track
    let isCurrent: Bool
    let isPlaying: Bool
    let onSelect: () -> Void

    var body: some View {
        Button(action: onSelect) {
            HStack(spacing: 12) {
                CoverImage(url: track.artworkURL, cornerRadius: 8, symbolSize: 14)
                    .frame(width: 40, height: 40)
                VStack(alignment: .leading, spacing: 2) {
                    Text(track.title)
                        .font(.subheadline)
                        .bold(isCurrent)
                        .lineLimit(1)
                        .foregroundStyle(Theme.ink)
                    Text(track.artist)
                        .font(.caption)
                        .lineLimit(1)
                        .foregroundStyle(Theme.muted)
                }
                Spacer(minLength: 0)
                if isCurrent {
                    Image(systemName: isPlaying ? "speaker.wave.2.fill" : "speaker.fill")
                        .font(.caption)
                        .foregroundStyle(Theme.ink)
                        .accessibilityHidden(true)
                }
            }
            .contentShape(.rect)
        }
        .buttonStyle(.plain)
        .accessibilityLabel(isCurrent ? "Now playing: \(track.title) by \(track.artist)" : "\(track.title) by \(track.artist)")
    }
}
