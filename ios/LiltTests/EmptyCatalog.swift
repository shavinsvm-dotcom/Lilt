import Foundation
@testable import Lilt

struct EmptyCatalog: MusicCatalog {
    func search(query: String) async throws -> [Track] { [] }
    func radio(seed: Track, limit: Int) async throws -> [Track] { [] }
}
