import SwiftUI

/// "For you": picks built from saved songs, playlists and plays.
struct ForYouView: View {
    @Environment(Recommender.self) private var recommender

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 24) {
                    Text("From your saved songs, playlists and plays")
                        .font(.footnote)
                        .foregroundStyle(Theme.muted)
                    stateContent
                }
                .padding(.horizontal, Theme.pagePadding)
                .padding(.top, 4)
                .padding(.bottom, 24)
            }
            .scrollIndicators(.hidden)
            .navigationTitle("For you")
            .toolbarBackground(.hidden, for: .navigationBar)
            .toolbar {
                ToolbarItem(placement: .topBarTrailing) {
                    Button("Refresh picks", systemImage: "arrow.clockwise") {
                        refresh()
                    }
                    .labelStyle(.iconOnly)
                }
            }
        }
        .task {
            await recommender.load()
        }
    }

    @ViewBuilder
    private var stateContent: some View {
        switch recommender.status {
        case .idle, .loading:
            PicksLoadingView()
        case .ready:
            if recommender.sections.isEmpty {
                ContentUnavailableView {
                    Label("No new picks right now", systemImage: "sparkles")
                } description: {
                    Text("Play more songs or save a few.")
                }
            } else {
                ForEach(recommender.sections) { section in
                    ShelfView(section: section)
                }
            }
        case .empty:
            ContentUnavailableView {
                Label("Nothing to build on yet", systemImage: "sparkles")
            } description: {
                Text("Save a few songs or play some music, then come back for picks.")
            }
        case .error(let message):
            ContentUnavailableView {
                Label("Could not load picks", systemImage: "wifi.exclamationmark")
            } description: {
                Text(message)
            } actions: {
                Button("Try again") {
                    refresh()
                }
            }
        }
    }

    private func refresh() {
        Task { await recommender.load(force: true) }
    }
}
