import Foundation
import Observation

enum SearchStatus: Equatable {
    case idle
    case loading
    case ready
    case empty
    case failed(String)
}

/// Search state for the Search page.
@Observable
@MainActor
final class SearchModel {
    var query = ""
    private(set) var results: [Track] = []
    private(set) var status: SearchStatus = .idle
    private(set) var lastQuery = ""

    @ObservationIgnored private let catalog: MusicCatalog
    @ObservationIgnored private let library: Library
    @ObservationIgnored private var requestSerial = 0

    init(catalog: MusicCatalog, library: Library) {
        self.catalog = catalog
        self.library = library
    }

    func submit() async {
        let clean = query.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !clean.isEmpty else {
            clearResults()
            return
        }
        requestSerial += 1
        let serial = requestSerial
        lastQuery = clean
        status = .loading
        library.addSearch(clean)
        do {
            let found = try await catalog.search(query: clean)
            guard serial == requestSerial else { return }
            results = found
            status = found.isEmpty ? .empty : .ready
        } catch {
            guard serial == requestSerial else { return }
            results = []
            status = .failed("Could not search right now.")
        }
    }

    func submit(query term: String) async {
        query = term
        await submit()
    }

    func clearResults() {
        requestSerial += 1
        results = []
        status = .idle
    }
}
