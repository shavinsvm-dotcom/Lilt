import SwiftUI

/// Fullscreen player: artwork, lyrics and controls over the blurred cover.
struct NowPlayingView: View {
    @Environment(PlaybackController.self) private var player
    @Environment(\.dismiss) private var dismiss
    @State private var showsQueue = false

    var body: some View {
        ZStack {
            AmbientBackground(url: player.currentTrack?.artworkURL)
            if let track = player.currentTrack {
                NowPlayingContent(track: track, onClose: close, onShowQueue: showQueue)
            } else {
                ContentUnavailableView(
                    "Nothing playing",
                    systemImage: "music.note",
                    description: Text("Pick a song to start listening.")
                )
            }
        }
        .preferredColorScheme(.dark)
        .sheet(isPresented: $showsQueue) {
            QueueSheet()
        }
    }

    private func close() {
        dismiss()
    }

    private func showQueue() {
        showsQueue = true
    }
}
