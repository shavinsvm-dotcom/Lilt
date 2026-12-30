import Foundation

enum LyricsServiceError: LocalizedError {
    case unreachable
    case rateLimited
    case unavailable
    case invalidResponse

    var errorDescription: String? {
        switch self {
        case .unreachable: "Couldn’t reach the lyrics service. Check your connection and try again."
        case .rateLimited: "The lyrics service is busy right now. Try again in a moment."
        case .unavailable: "The lyrics service is temporarily unavailable."
        case .invalidResponse: "The lyrics service returned an unexpected response."
        }
    }
}

/// One record from LRCLIB.
struct LRCLIBRecord: Decodable, Sendable {
    let id: Int?
    let trackName: String?
    let artistName: String?
    let albumName: String?
    let duration: Double?
    let syncedLyrics: String?
    let plainLyrics: String?
    let instrumental: Bool?
}

/// Lyrics ready for display.
struct LyricsPayload: Equatable, Sendable {
    let lines: [LyricLine]
    let synced: Bool
    let instrumental: Bool
    let source: String
}

/// LRCLIB client: exact lookup, then search, with the desktop app's acceptance
/// and scoring rules (metadata match, version markers, duration, timestamps).
/// Word-level (lyricsfile) timing is not ported; line-synced and plain are.
struct LyricsService: Sendable {
    private static let base = "https://lrclib.net"
    private static let userAgent = "Lilt/1.0 (https://github.com/shavinsvm-dotcom/MusicWebsite)"
    private static let versionMarkers: Set<String> = [
        "live", "remix", "acoustic", "instrumental", "karaoke",
        "cover", "sped", "nightcore", "demo", "reprise", "remaster",
    ]

    private let session: URLSession

    init(session: URLSession = .shared) {
        self.session = session
    }

    func findLyrics(
        title: String,
        artist: String,
        album: String?,
        duration: Double?
    ) async throws -> LyricsPayload? {
        let cleanTitle = title.trimmingCharacters(in: .whitespacesAndNewlines)
        let cleanArtist = artist.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !cleanTitle.isEmpty, !cleanArtist.isEmpty else { return nil }
        let usableDuration: Double? = {
            guard let duration, duration >= 1, duration <= 3600 else { return nil }
            return duration
        }()

        var candidates: [LRCLIBRecord] = []
        var exactError: Error?

        var exactParams = ["track_name": cleanTitle, "artist_name": cleanArtist]
        let cleanAlbum = album?.trimmingCharacters(in: .whitespacesAndNewlines) ?? ""
        if !cleanAlbum.isEmpty { exactParams["album_name"] = cleanAlbum }
        if let usableDuration { exactParams["duration"] = String(Int(usableDuration.rounded())) }

        do {
            if let exact = try await fetchRecord(path: "/api/get", params: exactParams),
               hasUsableLyrics(exact) {
                if syncLevel(exact) == 2,
                   isAcceptable(exact, title: cleanTitle, artist: cleanArtist, duration: usableDuration) {
                    return payload(from: exact)
                }
                candidates.append(exact)
            }
        } catch {
            exactError = error
        }

        do {
            let found = try await searchRecords(title: cleanTitle, artist: cleanArtist)
            candidates.append(contentsOf: found)
        } catch {
            if candidates.isEmpty { throw exactError ?? error }
        }

        var unique: [Int: LRCLIBRecord] = [:]
        for record in candidates where hasUsableLyrics(record) {
            guard let id = record.id else { continue }
            if let existing = unique[id], syncLevel(existing) >= syncLevel(record) { continue }
            unique[id] = record
        }
        let eligible = unique.values.filter {
            isAcceptable($0, title: cleanTitle, artist: cleanArtist, duration: usableDuration)
        }
        guard !eligible.isEmpty else { return nil }

        if let synced = best(eligible.filter { syncLevel($0) == 2 }, title: cleanTitle, artist: cleanArtist, duration: usableDuration) {
            return payload(from: synced)
        }
        if let plain = best(eligible.filter { syncLevel($0) == 1 }, title: cleanTitle, artist: cleanArtist, duration: usableDuration) {
            return payload(from: plain)
        }
        if let instrumental = best(eligible.filter { $0.instrumental == true }, title: cleanTitle, artist: cleanArtist, duration: usableDuration) {
            return payload(from: instrumental)
        }
        return nil
    }

    // MARK: Network

    private func searchRecords(title: String, artist: String) async throws -> [LRCLIBRecord] {
        var params = ["track_name": title]
        if !artist.isEmpty { params["artist_name"] = artist }
        var results = try await fetchRecords(path: "/api/search", params: params)
        if results.isEmpty {
            let query = artist.isEmpty ? title : "\(title) \(artist)"
            results = try await fetchRecords(path: "/api/search", params: ["q": query])
        }
        return results
    }

    private func fetchRecord(path: String, params: [String: String]) async throws -> LRCLIBRecord? {
        let (status, data) = try await request(path: path, params: params)
        if status == 200 {
            guard let record = try? JSONDecoder().decode(LRCLIBRecord.self, from: data) else {
                throw LyricsServiceError.invalidResponse
            }
            return record
        }
        if status == 404 { return nil }
        throw statusError(status)
    }

    private func fetchRecords(path: String, params: [String: String]) async throws -> [LRCLIBRecord] {
        let (status, data) = try await request(path: path, params: params)
        if status == 200 {
            guard let records = try? JSONDecoder().decode([LRCLIBRecord].self, from: data) else {
                throw LyricsServiceError.invalidResponse
            }
            return records
        }
        throw statusError(status)
    }

    private func request(path: String, params: [String: String]) async throws -> (Int, Data) {
        guard var components = URLComponents(string: Self.base + path) else {
            throw LyricsServiceError.invalidResponse
        }
        components.queryItems = params
            .filter { !$0.value.isEmpty }
            .map { URLQueryItem(name: $0.key, value: $0.value) }
            .sorted { $0.name < $1.name }
        guard let url = components.url else { throw LyricsServiceError.invalidResponse }
        var request = URLRequest(url: url)
        request.timeoutInterval = 15
        request.setValue("application/json", forHTTPHeaderField: "Accept")
        request.setValue(Self.userAgent, forHTTPHeaderField: "User-Agent")
        do {
            let (data, response) = try await session.data(for: request)
            let status = (response as? HTTPURLResponse)?.statusCode ?? 0
            guard status != 0 else { throw LyricsServiceError.unreachable }
            return (status, data)
        } catch let error as LyricsServiceError {
            throw error
        } catch {
            throw LyricsServiceError.unreachable
        }
    }

    private func statusError(_ status: Int) -> LyricsServiceError {
        if status == 429 { return .rateLimited }
        if (500...599).contains(status) { return .unavailable }
        return .invalidResponse
    }

    // MARK: Rules

    private func hasUsableLyrics(_ record: LRCLIBRecord) -> Bool {
        if record.instrumental == true { return true }
        return !(record.syncedLyrics?.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty ?? true)
            || !(record.plainLyrics?.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty ?? true)
    }

    private func syncLevel(_ record: LRCLIBRecord) -> Int {
        if record.instrumental == true { return 0 }
        if !(record.syncedLyrics?.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty ?? true) { return 2 }
        if !(record.plainLyrics?.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty ?? true) { return 1 }
        return 0
    }

    private func normalize(_ value: String) -> String {
        value.lowercased()
            .components(separatedBy: CharacterSet.alphanumerics.inverted)
            .joined()
    }

    private func tokens(_ value: String) -> [String] {
        value.lowercased()
            .components(separatedBy: CharacterSet.alphanumerics.inverted)
            .filter { !$0.isEmpty }
    }

    private func matchesMetadata(_ record: LRCLIBRecord, title: String, artist: String) -> Bool {
        let recordTitle = normalize(record.trackName ?? "")
        let trackTitle = normalize(title)
        guard !recordTitle.isEmpty, !trackTitle.isEmpty else { return false }
        guard recordTitle == trackTitle || recordTitle.contains(trackTitle) || trackTitle.contains(recordTitle) else {
            return false
        }
        let recordArtist = normalize(record.artistName ?? "")
        let trackArtist = normalize(artist)
        if !recordArtist.isEmpty, !trackArtist.isEmpty {
            return recordArtist == trackArtist || recordArtist.contains(trackArtist) || trackArtist.contains(recordArtist)
        }
        return true
    }

    private func hasAlternateVersionMismatch(_ record: LRCLIBRecord, title: String) -> Bool {
        let recordTokens = Set(tokens(record.trackName ?? ""))
        let trackTokens = Set(tokens(title))
        let recordMarkers = Self.versionMarkers.filter { recordTokens.contains($0) }
        let trackMarkers = Self.versionMarkers.filter { trackTokens.contains($0) }
        return recordMarkers.contains { !trackMarkers.contains($0) }
    }

    private func timestampsFit(_ record: LRCLIBRecord, duration: Double) -> Bool {
        guard let syncedLyrics = record.syncedLyrics,
              !syncedLyrics.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty else { return true }
        let parsed = LRCParser.parse(syncedLyrics)
        guard parsed.synced else { return true }
        let times = parsed.lines.compactMap(\.time)
        guard times.count >= 2, let first = times.first, let last = times.last else { return false }
        let introTolerance = max(12, duration * 0.35)
        guard first >= -1, first <= introTolerance, last >= duration * 0.35, last <= duration + 2 else {
            return false
        }
        var previous = -Double.infinity
        for time in times {
            if !(time >= -1 && time >= previous - 0.05) { return false }
            previous = time
        }
        return true
    }

    private func isAcceptable(_ record: LRCLIBRecord, title: String, artist: String, duration: Double?) -> Bool {
        guard hasUsableLyrics(record) else { return false }
        guard matchesMetadata(record, title: title, artist: artist) else { return false }
        guard !hasAlternateVersionMismatch(record, title: title) else { return false }
        if let duration {
            if let recordDuration = record.duration, recordDuration >= 1 {
                let tolerance = max(3, min(8, duration * 0.03))
                if abs(recordDuration - duration) > tolerance { return false }
            }
            guard timestampsFit(record, duration: duration) else { return false }
        }
        return true
    }

    private func scoreRecord(_ record: LRCLIBRecord, title: String, artist: String, duration: Double?) -> Double {
        var score = 0.0
        let recordTitle = normalize(record.trackName ?? "")
        let trackTitle = normalize(title)
        if recordTitle == trackTitle {
            score += 1000
        } else if recordTitle.contains(trackTitle) || trackTitle.contains(recordTitle) {
            score += 250
        }
        if normalize(record.artistName ?? "") == normalize(artist) { score += 400 }
        if let duration, let recordDuration = record.duration {
            score -= abs(recordDuration - duration) * 100
        }
        if syncLevel(record) == 2 { score += 80 }
        if let duration, let last = lastTimestamp(record) {
            let coverage = last / duration
            if coverage < 0.45 {
                score -= 30
            } else if coverage > 0.85 {
                score += 15
            }
        }
        return score
    }

    private func lastTimestamp(_ record: LRCLIBRecord) -> Double? {
        guard let syncedLyrics = record.syncedLyrics else { return nil }
        return LRCParser.parse(syncedLyrics).lines.compactMap(\.time).last
    }

    private func best(
        _ records: [LRCLIBRecord],
        title: String,
        artist: String,
        duration: Double?
    ) -> LRCLIBRecord? {
        var winner: LRCLIBRecord?
        var winnerScore = -Double.infinity
        for record in records {
            let value = scoreRecord(record, title: title, artist: artist, duration: duration)
            if winner == nil || value > winnerScore {
                winner = record
                winnerScore = value
            }
        }
        return winner
    }

    private func payload(from record: LRCLIBRecord) -> LyricsPayload? {
        if record.instrumental == true {
            return LyricsPayload(lines: [], synced: false, instrumental: true, source: "LRCLIB")
        }
        if let syncedLyrics = record.syncedLyrics,
           !syncedLyrics.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty {
            let parsed = LRCParser.parse(syncedLyrics)
            if parsed.synced {
                return LyricsPayload(lines: parsed.lines, synced: true, instrumental: false, source: "LRCLIB · Synced")
            }
        }
        if let plainLyrics = record.plainLyrics,
           !plainLyrics.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty {
            let parsed = LRCParser.parse(plainLyrics)
            return LyricsPayload(lines: parsed.lines, synced: false, instrumental: false, source: "LRCLIB · Plain")
        }
        return nil
    }
}
