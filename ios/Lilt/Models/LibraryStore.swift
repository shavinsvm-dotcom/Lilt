import Foundation

/// Everything the library keeps between launches. Saved as JSON.
struct LibraryStore: Codable, Equatable, Sendable {
    var saved: [Track] = []
    var recent: [Track] = []
    var plays: [String: PlayEntry] = [:]
    var searches: [String] = []
    var playlists: [Playlist] = []
}
