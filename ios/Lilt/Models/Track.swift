import Foundation

/// One song, in the same shape the desktop app stores in its library.
struct Track: Codable, Identifiable, Hashable, Sendable {
    let id: String
    var title: String
    var artist: String
    var artwork: String?
    var album: String?
    var duration: Double?
    var previewURL: String?

    var artworkURL: URL? {
        guard let artwork else { return nil }
        return URL(string: artwork)
    }

    var preview: URL? {
        guard let previewURL else { return nil }
        return URL(string: previewURL)
    }
}
