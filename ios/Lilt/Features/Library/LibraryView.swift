import SwiftUI

/// Saved songs and recently played songs.
struct LibraryView: View {
    @Environment(Library.self) private var library
    @Environment(PlaybackController.self) private var player
    @Environment(AppNavigation.self) private var navigation

    var body: some View {
        NavigationStack {
            ScrollView {
                let saved = library.store.saved
                let recent = library.store.recent
                if saved.isEmpty && recent.isEmpty {
                    emptyState
                } else {
                    VStack(alignment: .leading, spacing: 24) {
                        Text("\(saved.count) saved · \(recent.count) recent")
                            .font(.footnote)
                            .foregroundStyle(Theme.muted)
                        if !recent.isEmpty {
                            VStack(alignment: .leading, spacing: 12) {
                                SectionHeader(title: "Recently played")
                                ScrollView(.horizontal) {
                                    LazyHStack(spacing: 14) {
                                        ForEach(recent) { track in
                                            TrackCard(track: track) {
                                                player.play(track, in: recent)
                                            }
                                        }
                                    }
                                    .padding(.vertical, 4)
                                }
                                .scrollIndicators(.hidden)
                            }
                        }
                        if !saved.isEmpty {
                            VStack(alignment: .leading, spacing: 8) {
                                SectionHeader(title: "Saved songs")
                                LazyVStack(spacing: 6) {
                                    ForEach(saved) { track in
                                        TrackRow(track: track) {
                                            player.play(track, in: saved)
                                        }
                                    }
                                }
                            }
                        }
                    }
                    .padding(.horizontal, Theme.pagePadding)
                    .padding(.top, 4)
                    .padding(.bottom, 24)
                }
            }
            .scrollIndicators(.hidden)
            .navigationTitle("Library")
            .toolbarBackground(.hidden, for: .navigationBar)
        }
    }

    private var emptyState: some View {
        ContentUnavailableView {
            Label("Your library is empty", systemImage: "music.note.list")
        } description: {
            Text("Search for songs and save the ones you love.")
        } actions: {
            Button("Find music") {
                navigation.tab = .search
            }
            .buttonStyle(.borderedProminent)
            .tint(.white)
            .foregroundStyle(.black)
        }
        .padding(.top, 80)
    }
}
