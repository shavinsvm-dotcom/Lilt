import SwiftUI

@main
struct LiltApp: App {
    @State private var library: Library
    @State private var toast: ToastCenter
    @State private var player: PlaybackController
    @State private var recommender: Recommender
    @State private var searchModel: SearchModel
    @State private var lyricsLoader: LyricsLoader
    @State private var navigation: AppNavigation

    init() {
        let library = Library()
        let toast = ToastCenter()
        let catalog = ITunesCatalog()
        _library = State(initialValue: library)
        _toast = State(initialValue: toast)
        _player = State(initialValue: PlaybackController(catalog: catalog, library: library, toast: toast))
        _recommender = State(initialValue: Recommender(catalog: catalog, library: library))
        _searchModel = State(initialValue: SearchModel(catalog: catalog, library: library))
        _lyricsLoader = State(initialValue: LyricsLoader())
        _navigation = State(initialValue: AppNavigation())
    }

    var body: some Scene {
        WindowGroup {
            RootView()
                .environment(library)
                .environment(toast)
                .environment(player)
                .environment(recommender)
                .environment(searchModel)
                .environment(lyricsLoader)
                .environment(navigation)
        }
    }
}
