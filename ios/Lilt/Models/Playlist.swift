import Foundation

struct Playlist: Codable, Identifiable, Hashable, Sendable {
    let id: String
    var name: String
    var createdAt: TimeInterval
    var tracks: [Track]
}
