import SwiftUI

/// The "⋯" menu on a track row.
struct TrackMenu: View {
    @Environment(Library.self) private var library
    @Environment(PlaybackController.self) private var player
    @Environment(ToastCenter.self) private var toast
    let track: Track
    var playlistID: String?
    @State private var saveTrigger = 0

    var body: some View {
        Menu {
            Button("Play next", systemImage: "text.line.first.and.arrowtriangle.forward") {
                player.playNextInQueue(track)
            }
            Button("Add to queue", systemImage: "text.badge.plus") {
                player.addToQueue(track)
            }
            Button(
                library.isSaved(track) ? "Remove from library" : "Save to library",
                systemImage: library.isSaved(track) ? "heart.slash" : "heart",
                action: toggleSaved
            )
            if !library.store.playlists.isEmpty {
                Menu("Add to playlist", systemImage: "music.note.list") {
                    ForEach(library.store.playlists) { playlist in
                        Button(playlist.name) {
                            add(to: playlist)
                        }
                    }
                }
            }
            if let playlistID {
                Divider()
                Button(role: .destructive) {
                    library.remove(track, fromPlaylist: playlistID)
                } label: {
                    Label("Remove from playlist", systemImage: "minus.circle")
                }
            }
        } label: {
            Image(systemName: "ellipsis")
                .font(.footnote.weight(.semibold))
                .foregroundStyle(Theme.muted)
                .frame(width: 44, height: 44)
                .contentShape(.rect)
        }
        .accessibilityLabel("Options for \(track.title)")
        .sensoryFeedback(.success, trigger: saveTrigger)
    }

    private func toggleSaved() {
        library.toggleSaved(track)
        saveTrigger += 1
    }

    private func add(to playlist: Playlist) {
        if library.add(track, toPlaylist: playlist.id) {
            toast.show("Added to \(playlist.name)")
        } else {
            toast.show("Already in \(playlist.name)")
        }
    }
}
