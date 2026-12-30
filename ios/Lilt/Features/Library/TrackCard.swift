import SwiftUI

/// Cover card used in horizontal rails.
struct TrackCard: View {
    let track: Track
    let onPlay: () -> Void

    var body: some View {
        Button(action: onPlay) {
            VStack(alignment: .leading, spacing: 8) {
                CoverImage(url: track.artworkURL, cornerRadius: 16, symbolSize: 28)
                    .frame(width: 148, height: 148)
                    .shadow(color: .black.opacity(0.35), radius: 12, y: 6)
                Text(track.title)
                    .font(.subheadline.weight(.semibold))
                    .lineLimit(1)
                    .foregroundStyle(Theme.ink)
                Text(track.artist)
                    .font(.caption)
                    .lineLimit(1)
                    .foregroundStyle(Theme.muted)
            }
            .frame(width: 148, alignment: .leading)
        }
        .buttonStyle(PressScaleButtonStyle(pressedScale: 0.985))
        .accessibilityElement(children: .combine)
        .accessibilityLabel("Play \(track.title) by \(track.artist)")
    }
}
