import Foundation
@testable import Lilt

/// Catalogue stub: radio results per seed id, plus one shared search result list.
struct MockCatalog: MusicCatalog {
    struct Failure: Error {}

    var radioResults: [String: [Track]] = [:]
    var searchResults: [Track] = []
    var fails = false

    func search(query: String) async throws -> [Track] {
        if fails { throw Failure() }
        return searchResults
    }

    func radio(seed: Track, limit: Int) async throws -> [Track] {
        if fails { throw Failure() }
        return Array((radioResults[seed.id] ?? []).prefix(limit))
    }
}
