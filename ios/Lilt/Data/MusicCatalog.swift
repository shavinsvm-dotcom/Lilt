import Foundation

/// Where songs come from. The iOS app uses the public iTunes Search catalogue;
/// the rest of the app only sees this protocol.
protocol MusicCatalog: Sendable {
    func search(query: String) async throws -> [Track]

    /// Songs similar to the seed, for "For you" and for radio continuation.
    func radio(seed: Track, limit: Int) async throws -> [Track]
}
