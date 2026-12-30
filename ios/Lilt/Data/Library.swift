import Foundation
import Observation

/// The on-device library: saved songs, recent plays, history and playlists.
/// Stored as one JSON file in Application Support.
@Observable
@MainActor
final class Library {
    var store: LibraryStore {
        didSet { save() }
    }

    @ObservationIgnored private let fileURL: URL

    init(fileURL: URL? = nil) {
        let resolved: URL
        if let fileURL {
            resolved = fileURL
        } else {
            let directory = URL.applicationSupportDirectory.appending(path: "Lilt", directoryHint: .isDirectory)
            try? FileManager.default.createDirectory(at: directory, withIntermediateDirectories: true)
            resolved = directory.appending(path: "lilt-library.json")
        }
        self.fileURL = resolved
        if let data = try? Data(contentsOf: resolved),
           let decoded = try? JSONDecoder().decode(LibraryStore.self, from: data) {
            store = decoded
        } else {
            store = LibraryStore()
        }
    }

    // MARK: Plays

    func recordPlay(_ track: Track) {
        let previous = store.plays[track.id]
        store.plays[track.id] = PlayEntry(
            count: min(999, (previous?.count ?? 0) + 1),
            last: Date.now.timeIntervalSince1970,
            track: track
        )
        if store.plays.count > 200 {
            let kept = store.plays
                .sorted { $0.value.last > $1.value.last }
                .prefix(200)
            store.plays = Dictionary(uniqueKeysWithValues: kept.map { ($0.key, $0.value) })
        }
    }

    func addRecent(_ track: Track) {
        store.recent.removeAll { $0.id == track.id }
        store.recent.insert(track, at: 0)
        if store.recent.count > 12 { store.recent = Array(store.recent.prefix(12)) }
    }

    // MARK: Saved songs

    func isSaved(_ track: Track) -> Bool {
        store.saved.contains { $0.id == track.id }
    }

    func toggleSaved(_ track: Track) {
        if isSaved(track) {
            store.saved.removeAll { $0.id == track.id }
        } else {
            store.saved.insert(track, at: 0)
        }
    }

    // MARK: Searches

    func addSearch(_ query: String) {
        let clean = query.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !clean.isEmpty else { return }
        store.searches.removeAll { $0.caseInsensitiveCompare(clean) == .orderedSame }
        store.searches.insert(clean, at: 0)
        if store.searches.count > 6 { store.searches = Array(store.searches.prefix(6)) }
    }

    // MARK: Playlists

    @discardableResult
    func createPlaylist(named name: String) -> Playlist? {
        let clean = name.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !clean.isEmpty else { return nil }
        let playlist = Playlist(
            id: UUID().uuidString,
            name: clean,
            createdAt: Date.now.timeIntervalSince1970,
            tracks: []
        )
        store.playlists.insert(playlist, at: 0)
        return playlist
    }

    func deletePlaylist(id: String) {
        store.playlists.removeAll { $0.id == id }
    }

    func playlist(id: String) -> Playlist? {
        store.playlists.first { $0.id == id }
    }

    /// Returns false when the track is already in the playlist.
    @discardableResult
    func add(_ track: Track, toPlaylist id: String) -> Bool {
        guard let index = store.playlists.firstIndex(where: { $0.id == id }) else { return false }
        if store.playlists[index].tracks.contains(where: { $0.id == track.id }) { return false }
        store.playlists[index].tracks.append(track)
        return true
    }

    func remove(_ track: Track, fromPlaylist id: String) {
        guard let index = store.playlists.firstIndex(where: { $0.id == id }) else { return }
        store.playlists[index].tracks.removeAll { $0.id == track.id }
    }

    // MARK: Saving

    private func save() {
        guard let data = try? JSONEncoder().encode(store) else { return }
        try? data.write(to: fileURL, options: .atomic)
    }
}
