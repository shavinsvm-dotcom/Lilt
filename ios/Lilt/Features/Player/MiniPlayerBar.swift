import SwiftUI

/// Compact dock player shown above the bottom navigation while a song is loaded.
struct MiniPlayerBar: View {
    @Environment(PlaybackController.self) private var player
    @Environment(AppNavigation.self) private var navigation

    var body: some View {
        if let track = player.currentTrack {
            HStack(spacing: 6) {
                Button(action: openPlayer) {
                    HStack(spacing: 10) {
                        CoverImage(url: track.artworkURL, cornerRadius: 10, symbolSize: 16)
                            .frame(width: 42, height: 42)
                        VStack(alignment: .leading, spacing: 1) {
                            Text(track.title)
                                .font(.footnote.weight(.semibold))
                                .lineLimit(1)
                                .foregroundStyle(Theme.ink)
                            Text(track.artist)
                                .font(.caption)
                                .lineLimit(1)
                                .foregroundStyle(Theme.muted)
                        }
                        Spacer(minLength: 0)
                    }
                    .contentShape(.rect)
                }
                .buttonStyle(.plain)
                .accessibilityLabel("Open player for \(track.title) by \(track.artist)")

                Button(
                    player.state == .playing ? "Pause" : "Play",
                    systemImage: player.state == .playing ? "pause.fill" : "play.fill",
                    action: togglePlay
                )
                .labelStyle(.iconOnly)
                .contentTransition(.symbolEffect(.replace.downUp))
                .font(.system(size: 16, weight: .semibold))
                .frame(width: 44, height: 44)
                .contentShape(.rect)

                Button("Next", systemImage: "forward.end.fill", action: playNext)
                    .labelStyle(.iconOnly)
                    .font(.system(size: 16, weight: .semibold))
                    .frame(width: 44, height: 44)
                    .contentShape(.rect)
            }
            .foregroundStyle(Theme.ink)
            .buttonStyle(PressScaleButtonStyle(pressedScale: 0.92))
            .padding(.leading, 8)
            .padding(.trailing, 4)
            .padding(.vertical, 6)
            .glassPanel(cornerRadius: 20)
            .padding(.horizontal, 12)
            .padding(.bottom, 8)
        }
    }

    private func openPlayer() {
        navigation.showsNowPlaying = true
    }

    private func togglePlay() {
        player.togglePlay()
    }

    private func playNext() {
        player.playNext()
    }
}
