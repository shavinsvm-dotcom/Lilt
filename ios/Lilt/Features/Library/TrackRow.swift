import SwiftUI

/// A song row: tap the main part to play, "⋯" for queue, save and playlist actions.
struct TrackRow: View {
    @Environment(PlaybackController.self) private var player
    let track: Track
    var playlistID: String?
    let onPlay: () -> Void

    var body: some View {
        HStack(spacing: 12) {
            Button(action: onPlay) {
                HStack(spacing: 12) {
                    CoverImage(url: track.artworkURL, cornerRadius: 10, symbolSize: 16)
                        .frame(width: 48, height: 48)
                    VStack(alignment: .leading, spacing: 2) {
                        Text(track.title)
                            .font(.subheadline.weight(.semibold))
                            .lineLimit(1)
                            .foregroundStyle(Theme.ink)
                        Text(track.artist)
                            .font(.caption)
                            .lineLimit(1)
                            .foregroundStyle(Theme.muted)
                    }
                    Spacer(minLength: 0)
                    if track.id == player.currentTrack?.id {
                        Image(systemName: player.state == .playing ? "speaker.wave.2.fill" : "speaker.fill")
                            .font(.caption)
                            .foregroundStyle(Theme.ink)
                            .accessibilityHidden(true)
                    }
                }
                .contentShape(.rect)
            }
            .buttonStyle(.plain)
            .accessibilityLabel("Play \(track.title) by \(track.artist)")

            TrackMenu(track: track, playlistID: playlistID)
        }
        .padding(.vertical, 2)
    }
}
