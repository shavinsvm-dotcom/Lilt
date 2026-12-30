import Foundation

/// Catalogue backed by the public iTunes Search API. Each track carries a
/// 30-second preview stream, artwork and metadata. No API key is needed.
struct ITunesCatalog: MusicCatalog {
    private struct SearchResponse: Decodable {
        let results: [Item]
    }

    private struct Item: Decodable {
        let trackId: Int?
        let trackName: String?
        let artistName: String?
        let collectionName: String?
        let artworkUrl100: String?
        let previewUrl: String?
        let trackTimeMillis: Int?
    }

    private let session: URLSession

    init(session: URLSession = .shared) {
        self.session = session
    }

    func search(query: String) async throws -> [Track] {
        let clean = query.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !clean.isEmpty else { return [] }
        guard var components = URLComponents(string: "https://itunes.apple.com/search") else {
            throw URLError(.badURL)
        }
        components.queryItems = [
            URLQueryItem(name: "term", value: clean),
            URLQueryItem(name: "media", value: "music"),
            URLQueryItem(name: "entity", value: "song"),
            URLQueryItem(name: "limit", value: "25"),
            URLQueryItem(name: "country", value: regionCode),
        ]
        guard let url = components.url else { throw URLError(.badURL) }
        var request = URLRequest(url: url)
        request.timeoutInterval = 15

        let (data, response) = try await session.data(for: request)
        guard let http = response as? HTTPURLResponse, (200..<300).contains(http.statusCode) else {
            throw URLError(.badServerResponse)
        }
        let decoded = try JSONDecoder().decode(SearchResponse.self, from: data)
        return decoded.results.compactMap(map)
    }

    /// iTunes has no radio endpoint, so radio is "more songs by the same artist".
    func radio(seed: Track, limit: Int) async throws -> [Track] {
        let artist = seed.artist.trimmingCharacters(in: .whitespacesAndNewlines)
        var found = artist.isEmpty ? [] : try await search(query: artist)
        if found.isEmpty { found = try await search(query: seed.title) }

        var seen: Set<String> = [seed.id]
        var out: [Track] = []
        for track in found where !seen.contains(track.id) {
            seen.insert(track.id)
            out.append(track)
            if out.count >= limit { break }
        }
        return out
    }

    private var regionCode: String {
        Locale.current.region?.identifier.lowercased() ?? "us"
    }

    private func map(_ item: Item) -> Track? {
        guard let trackId = item.trackId,
              let title = item.trackName,
              let preview = item.previewUrl,
              !preview.isEmpty else { return nil }
        let artwork = item.artworkUrl100?.replacing("100x100bb", with: "600x600bb")
        return Track(
            id: "itunes-\(trackId)",
            title: title,
            artist: item.artistName ?? "Unknown artist",
            artwork: artwork,
            album: item.collectionName,
            duration: item.trackTimeMillis.map { Double($0) / 1000 },
            previewURL: preview
        )
    }
}
