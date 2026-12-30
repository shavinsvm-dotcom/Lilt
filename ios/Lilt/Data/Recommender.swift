import Foundation
import Observation

/// "For you": builds seeds from the library, then shelves of fresh picks.
/// Port of buildSeeds() and loadForYou() from the desktop app.
@Observable
@MainActor
final class Recommender {
    enum Status: Equatable {
        case idle
        case loading
        case ready
        case empty
        case error(String)
    }

    struct Section: Identifiable, Equatable {
        let id = UUID()
        let title: String
        let tracks: [Track]
    }

    private(set) var status: Status = .idle
    private(set) var sections: [Section] = []

    @ObservationIgnored private let catalog: MusicCatalog
    @ObservationIgnored private let library: Library
    @ObservationIgnored private var loadedKey = ""
    @ObservationIgnored private var requestSerial = 0

    init(catalog: MusicCatalog, library: Library) {
        self.catalog = catalog
        self.library = library
    }

    /// Up to three seed tracks, one per artist, weighted by library signals.
    func seeds() -> [Track] {
        struct Entry {
            var track: Track
            var weight: Int
        }
        var scores: [String: Entry] = [:]
        func add(_ track: Track, _ weight: Int) {
            var entry = scores[track.id] ?? Entry(track: track, weight: 0)
            entry.weight += weight
            entry.track = track
            scores[track.id] = entry
        }
        library.store.saved.forEach { add($0, 5) }
        library.store.playlists.forEach { playlist in
            playlist.tracks.forEach { add($0, 3) }
        }
        library.store.plays.values.forEach { entry in
            add(entry.track, min(5, entry.count))
        }
        library.store.recent.forEach { add($0, 1) }

        let ranked = scores.values.sorted { a, b in
            if a.weight != b.weight { return a.weight > b.weight }
            let lastA = library.store.plays[a.track.id]?.last ?? 0
            let lastB = library.store.plays[b.track.id]?.last ?? 0
            if lastA != lastB { return lastB > lastA }
            return a.track.id < b.track.id
        }

        var out: [Track] = []
        var artists = Set<String>()
        for entry in ranked {
            let artist = entry.track.artist.trimmingCharacters(in: .whitespacesAndNewlines).lowercased()
            if !artist.isEmpty && artist != "unknown artist" {
                if artists.contains(artist) { continue }
                artists.insert(artist)
            }
            out.append(entry.track)
            if out.count >= 3 { break }
        }
        return out
    }

    /// Loads shelves for the current seeds. Skips work when the same seeds are
    /// already loading or ready, unless `force` is true.
    func load(force: Bool = false) async {
        let seeds = seeds()
        guard !seeds.isEmpty else {
            requestSerial += 1
            status = .empty
            sections = []
            loadedKey = ""
            return
        }
        let key = seeds.map(\.id).joined(separator: "|")
        if !force {
            if case .loading = status, loadedKey == key { return }
            if case .ready = status, loadedKey == key { return }
        }
        requestSerial += 1
        let serial = requestSerial
        loadedKey = key
        status = .loading
        sections = []

        var known = Set<String>()
        library.store.saved.forEach { known.insert($0.id) }
        library.store.recent.forEach { known.insert($0.id) }
        library.store.playlists.forEach { $0.tracks.forEach { known.insert($0.id) } }
        library.store.plays.keys.forEach { known.insert($0) }
        seeds.forEach { known.insert($0.id) }

        // One group per seed, in parallel, with a search fallback.
        var groups: [(seed: Track, tracks: [Track])] = []
        await withTaskGroup(of: (Int, [Track]).self) { group in
            for (index, seed) in seeds.enumerated() {
                group.addTask { [catalog] in
                    var tracks: [Track] = []
                    if let found = try? await catalog.radio(seed: seed, limit: 20), !found.isEmpty {
                        tracks = found
                    } else if let found = try? await catalog.search(query: seed.artist.isEmpty ? seed.title : seed.artist) {
                        tracks = found
                    }
                    return (index, tracks)
                }
            }
            var collected: [Int: [Track]] = [:]
            for await (index, tracks) in group { collected[index] = tracks }
            groups = seeds.enumerated().map { ($0.element, collected[$0.offset] ?? []) }
        }
        guard serial == requestSerial else { return }

        var used = Set<String>()
        var seedSections: [Section] = []
        for item in groups {
            var fresh: [Track] = []
            for track in item.tracks {
                if known.contains(track.id) || used.contains(track.id) { continue }
                used.insert(track.id)
                fresh.append(track)
                if fresh.count >= 12 { break }
            }
            if !fresh.isEmpty {
                let artist = item.seed.artist.trimmingCharacters(in: .whitespacesAndNewlines)
                let title = (artist.isEmpty || artist.lowercased() == "unknown artist")
                    ? "More like “\(item.seed.title)”"
                    : "More like \(artist)"
                seedSections.append(Section(title: title, tracks: fresh))
            }
        }

        if seedSections.isEmpty {
            let allFailed = groups.allSatisfy { $0.tracks.isEmpty }
            status = allFailed ? .error("Could not load picks right now.") : .ready
            sections = []
            return
        }

        // "Made for you": round-robin across the seed sections, max 18.
        var mix: [Track] = []
        var mixSeen = Set<String>()
        for index in 0..<12 {
            var added = false
            for section in seedSections where index < section.tracks.count {
                let track = section.tracks[index]
                if mixSeen.contains(track.id) { continue }
                mixSeen.insert(track.id)
                mix.append(track)
                added = true
                if mix.count >= 18 { break }
            }
            if !added || mix.count >= 18 { break }
        }
        sections = [Section(title: "Made for you", tracks: mix)] + seedSections
        status = .ready
    }
}
