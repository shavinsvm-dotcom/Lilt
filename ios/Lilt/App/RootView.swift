import SwiftUI

/// App shell: ambient background, the current page, the mini player, the dock
/// and the toast overlay. The fullscreen player opens as a cover.
struct RootView: View {
    @Environment(PlaybackController.self) private var player
    @Environment(AppNavigation.self) private var navigation

    var body: some View {
        @Bindable var navigation = navigation
        ZStack {
            AmbientBackground(url: player.currentTrack?.artworkURL)
            VStack(spacing: 0) {
                page
                    .frame(maxWidth: .infinity, maxHeight: .infinity)
                MiniPlayerBar()
                BottomDock()
            }
        }
        .overlay(alignment: .top) {
            ToastView()
                .padding(.top, 8)
        }
        .preferredColorScheme(.dark)
        .tint(.white)
        .fullScreenCover(isPresented: $navigation.showsNowPlaying) {
            NowPlayingView()
        }
    }

    @ViewBuilder
    private var page: some View {
        switch navigation.tab {
        case .library:
            LibraryView()
        case .forYou:
            ForYouView()
        case .search:
            SearchView()
        case .playlists:
            PlaylistsView()
        }
    }
}
