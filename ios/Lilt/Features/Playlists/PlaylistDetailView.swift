import SwiftUI

/// One playlist: play all, remove songs, delete the playlist.
struct PlaylistDetailView: View {
    @Environment(Library.self) private var library
    @Environment(PlaybackController.self) private var player
    @Environment(\.dismiss) private var dismiss
    let playlistID: String
    @State private var showsDelete = false

    private var playlist: Playlist? {
        library.playlist(id: playlistID)
    }

    var body: some View {
        Group {
            if let playlist {
                if playlist.tracks.isEmpty {
                    ContentUnavailableView(
                        "No songs yet",
                        systemImage: "music.note",
                        description: Text("Use the ⋯ menu on any song to add it here.")
                    )
                } else {
                    ScrollView {
                        LazyVStack(spacing: 6) {
                            ForEach(playlist.tracks) { track in
                                TrackRow(track: track, playlistID: playlist.id) {
                                    player.play(track, in: playlist.tracks)
                                }
                            }
                        }
                        .padding(.horizontal, Theme.pagePadding)
                        .padding(.top, 8)
                        .padding(.bottom, 24)
                    }
                    .scrollIndicators(.hidden)
                }
            } else {
                ContentUnavailableView("Playlist not found", systemImage: "music.note.list")
            }
        }
        .navigationTitle(playlist?.name ?? "Playlist")
        .navigationBarTitleDisplayMode(.inline)
        .toolbarBackground(.hidden, for: .navigationBar)
        .toolbar {
            ToolbarItemGroup(placement: .topBarTrailing) {
                if let playlist {
                    if !playlist.tracks.isEmpty {
                        Button("Play all", systemImage: "play.fill") {
                            playAll(playlist)
                        }
                        .labelStyle(.iconOnly)
                    }
                    Button("Delete playlist", systemImage: "trash") {
                        showsDelete = true
                    }
                    .labelStyle(.iconOnly)
                }
            }
        }
        .confirmationDialog(
            "Delete \(playlist?.name ?? "playlist")?",
            isPresented: $showsDelete,
            titleVisibility: .visible
        ) {
            Button("Delete playlist", role: .destructive) {
                deletePlaylist()
            }
        } message: {
            Text("This cannot be undone.")
        }
    }

    private func playAll(_ playlist: Playlist) {
        guard let first = playlist.tracks.first else { return }
        player.play(first, in: playlist.tracks)
    }

    private func deletePlaylist() {
        library.deletePlaylist(id: playlistID)
        dismiss()
    }
}
