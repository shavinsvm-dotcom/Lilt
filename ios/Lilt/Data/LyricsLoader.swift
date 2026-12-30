import Foundation
import Observation

enum LyricsState: Equatable {
    case idle
    case loading
    case ready(LyricsPayload)
    case empty
    case failed(String)

    var isSynced: Bool {
        if case .ready(let payload) = self { return payload.synced }
        return false
    }

    var sourceLabel: String {
        if case .ready(let payload) = self { return payload.source }
        return ""
    }
}

/// Loads and caches lyrics for the current track, plus the timing offset.
@Observable
@MainActor
final class LyricsLoader {
    private(set) var state: LyricsState = .idle
    private(set) var trackID: String?
    var offset: Double = 0

    @ObservationIgnored private let service: LyricsService
    @ObservationIgnored private var cache: [String: LyricsPayload?] = [:]
    @ObservationIgnored private var loadTask: Task<Void, Never>?
    @ObservationIgnored private var lastTrack: Track?

    init(service: LyricsService = LyricsService()) {
        self.service = service
    }

    var offsetLabel: String {
        guard offset != 0 else { return "0.0 s" }
        let sign = offset > 0 ? "+" : "−"
        let value = abs(offset).formatted(.number.precision(.fractionLength(1)))
        return "\(sign)\(value) s"
    }

    /// Starts loading lyrics for `track` unless it is already shown or loading.
    func load(for track: Track) {
        lastTrack = track
        guard trackID != track.id else { return }
        loadTask?.cancel()
        trackID = track.id
        offset = 0
        if let cached = cache[track.id] {
            state = cached.map(LyricsState.ready) ?? .empty
            return
        }
        start(track)
    }

    /// Tries the same track again after a failure.
    func retry() {
        guard let track = lastTrack else { return }
        loadTask?.cancel()
        cache[track.id] = nil
        trackID = track.id
        start(track)
    }

    func adjustOffset(by delta: Double) {
        let stepped = ((offset + delta) * 10).rounded() / 10
        offset = min(60, max(-60, stepped))
    }

    func resetOffset() {
        offset = 0
    }

    private func start(_ track: Track) {
        state = .loading
        loadTask = Task { [weak self] in
            guard let self else { return }
            do {
                let payload = try await self.service.findLyrics(
                    title: track.title,
                    artist: track.artist,
                    album: track.album,
                    duration: track.duration
                )
                if Task.isCancelled { return }
                self.cache[track.id] = payload
                guard self.trackID == track.id else { return }
                self.state = payload.map(LyricsState.ready) ?? .empty
            } catch is CancellationError {
                // A new track replaced this request.
            } catch {
                guard self.trackID == track.id else { return }
                self.state = .failed("Could not load lyrics.")
            }
        }
    }
}
