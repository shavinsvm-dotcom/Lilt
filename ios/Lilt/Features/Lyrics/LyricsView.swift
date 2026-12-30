import SwiftUI

/// Lyrics panel for the fullscreen player. Loads lyrics for the current track.
struct LyricsView: View {
    @Environment(PlaybackController.self) private var player
    @Environment(LyricsLoader.self) private var loader

    var body: some View {
        VStack(spacing: 4) {
            LyricsHeader()
            LyricsContent()
                .frame(maxWidth: .infinity, maxHeight: .infinity)
        }
        .task(id: player.currentTrack?.id) {
            if let track = player.currentTrack { loader.load(for: track) }
        }
    }
}
