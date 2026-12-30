import SwiftUI

/// Song search with recent searches and result rows.
struct SearchView: View {
    @Environment(SearchModel.self) private var model
    @Environment(Library.self) private var library
    @Environment(PlaybackController.self) private var player

    var body: some View {
        @Bindable var model = model
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 10) {
                    resultsContent
                }
                .padding(.horizontal, Theme.pagePadding)
                .padding(.top, 4)
                .padding(.bottom, 24)
            }
            .scrollIndicators(.hidden)
            .navigationTitle("Search")
            .toolbarBackground(.hidden, for: .navigationBar)
            .searchable(
                text: $model.query,
                placement: .navigationBarDrawer(displayMode: .always),
                prompt: "Search songs, albums, artists"
            )
            .onSubmit(of: .search) {
                search()
            }
            .onChange(of: model.query) { _, newValue in
                if newValue.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty {
                    model.clearResults()
                }
            }
        }
    }

    @ViewBuilder
    private var resultsContent: some View {
        switch model.status {
        case .idle:
            if model.query.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty,
               !library.store.searches.isEmpty {
                RecentSearchesView(terms: library.store.searches) { term in
                    Task { await model.submit(query: term) }
                }
            } else {
                ContentUnavailableView(
                    "Search music",
                    systemImage: "magnifyingglass",
                    description: Text("Find songs, albums and artists.")
                )
                .padding(.top, 60)
            }
        case .loading:
            VStack(spacing: 10) {
                ProgressView()
                    .tint(.white)
                Text("Searching…")
                    .font(.subheadline)
                    .foregroundStyle(Theme.muted)
            }
            .frame(maxWidth: .infinity)
            .padding(.top, 48)
        case .ready:
            LazyVStack(spacing: 6) {
                ForEach(model.results) { track in
                    TrackRow(track: track) {
                        player.play(track, in: model.results)
                    }
                }
            }
        case .empty:
            ContentUnavailableView.search(text: model.lastQuery)
                .padding(.top, 60)
        case .failed(let message):
            ContentUnavailableView {
                Label("Search failed", systemImage: "wifi.exclamationmark")
            } description: {
                Text(message)
            } actions: {
                Button("Try again") {
                    search()
                }
            }
            .padding(.top, 40)
        }
    }

    private func search() {
        Task { await model.submit() }
    }
}
