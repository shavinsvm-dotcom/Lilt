import Foundation

enum AppTab: String, CaseIterable, Identifiable, Hashable {
    case library
    case forYou
    case search
    case playlists

    var id: Self { self }

    var title: String {
        switch self {
        case .library: "Library"
        case .forYou: "For you"
        case .search: "Search"
        case .playlists: "Playlists"
        }
    }

    var symbol: String {
        switch self {
        case .library: "books.vertical"
        case .forYou: "sparkles"
        case .search: "magnifyingglass"
        case .playlists: "music.note.list"
        }
    }
}
