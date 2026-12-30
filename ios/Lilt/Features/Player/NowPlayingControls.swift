import SwiftUI

/// Shuffle, previous, play/pause, next and repeat.
struct NowPlayingControls: View {
    @Environment(PlaybackController.self) private var player

    var body: some View {
        HStack(spacing: 0) {
            Button("Shuffle", systemImage: "shuffle", action: toggleShuffle)
                .labelStyle(.iconOnly)
                .font(.system(size: 16, weight: .semibold))
                .foregroundStyle(player.shuffleEnabled ? Theme.ink : Theme.muted)
                .symbolEffect(.bounce, value: player.shuffleEnabled)
                .frame(maxWidth: .infinity, minHeight: 44)
                .contentShape(.rect)

            Button("Previous", systemImage: "backward.end.fill", action: playPrevious)
                .labelStyle(.iconOnly)
                .font(.system(size: 22, weight: .semibold))
                .foregroundStyle(Theme.ink)
                .frame(maxWidth: .infinity, minHeight: 44)
                .contentShape(.rect)

            Button(
                player.state == .playing ? "Pause" : "Play",
                systemImage: player.state == .playing ? "pause.fill" : "play.fill",
                action: togglePlay
            )
            .labelStyle(.iconOnly)
            .font(.system(size: 30, weight: .semibold))
            .foregroundStyle(Theme.ink)
            .contentTransition(.symbolEffect(.replace.downUp))
            .frame(width: 72, minHeight: 56)
            .contentShape(.rect)

            Button("Next", systemImage: "forward.end.fill", action: playNext)
                .labelStyle(.iconOnly)
                .font(.system(size: 22, weight: .semibold))
                .foregroundStyle(Theme.ink)
                .frame(maxWidth: .infinity, minHeight: 44)
                .contentShape(.rect)

            Button(repeatTitle, systemImage: repeatSymbol, action: cycleRepeat)
                .labelStyle(.iconOnly)
                .font(.system(size: 16, weight: .semibold))
                .foregroundStyle(player.repeatMode == .off ? Theme.muted : Theme.ink)
                .frame(maxWidth: .infinity, minHeight: 44)
                .contentShape(.rect)
        }
        .buttonStyle(PressScaleButtonStyle(pressedScale: 0.92))
        .animation(Motion.release, value: player.state == .playing)
    }

    private var repeatTitle: String {
        switch player.repeatMode {
        case .off: "Repeat off"
        case .all: "Repeat all"
        case .one: "Repeat one"
        }
    }

    private var repeatSymbol: String {
        player.repeatMode == .one ? "repeat.1" : "repeat"
    }

    private func toggleShuffle() {
        player.toggleShuffle()
    }

    private func playPrevious() {
        player.playPrevious()
    }

    private func togglePlay() {
        player.togglePlay()
    }

    private func playNext() {
        player.playNext()
    }

    private func cycleRepeat() {
        player.cycleRepeat()
    }
}
