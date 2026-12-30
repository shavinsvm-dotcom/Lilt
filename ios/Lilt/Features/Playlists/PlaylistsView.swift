import SwiftUI

/// Grid of playlists with a "New playlist" action.
struct PlaylistsView: View {
    @Environment(Library.self) private var library
    @State private var showsNewPlaylist = false
    @State private var newName = ""

    private let columns = [GridItem(.adaptive(minimum: 148), spacing: 16)]

    var body: some View {
        NavigationStack {
            ScrollView {
                if library.store.playlists.isEmpty {
                    ContentUnavailableView {
                        Label("No playlists yet", systemImage: "music.note.list")
                    } description: {
                        Text("Make a playlist and add songs to it.")
                    } actions: {
                        Button("New playlist") {
                            showsNewPlaylist = true
                        }
                        .buttonStyle(.borderedProminent)
                        .tint(.white)
                        .foregroundStyle(.black)
                    }
                    .padding(.top, 80)
                } else {
                    LazyVGrid(columns: columns, spacing: 20) {
                        ForEach(library.store.playlists) { playlist in
                            NavigationLink(value: playlist) {
                                PlaylistCard(playlist: playlist)
                            }
                            .buttonStyle(PressScaleButtonStyle(pressedScale: 0.985))
                        }
                    }
                    .padding(.horizontal, Theme.pagePadding)
                    .padding(.top, 8)
                    .padding(.bottom, 24)
                }
            }
            .scrollIndicators(.hidden)
            .navigationTitle("Playlists")
            .toolbarBackground(.hidden, for: .navigationBar)
            .toolbar {
                ToolbarItem(placement: .topBarTrailing) {
                    Button("New playlist", systemImage: "plus") {
                        showsNewPlaylist = true
                    }
                    .labelStyle(.iconOnly)
                }
            }
            .navigationDestination(for: Playlist.self) { playlist in
                PlaylistDetailView(playlistID: playlist.id)
            }
            .alert("New playlist", isPresented: $showsNewPlaylist) {
                TextField("Playlist name", text: $newName)
                Button("Create") {
                    createPlaylist()
                }
                Button("Cancel", role: .cancel) {
                    newName = ""
                }
            } message: {
                Text("Give your playlist a name.")
            }
        }
    }

    private func createPlaylist() {
        library.createPlaylist(named: newName)
        newName = ""
    }
}
