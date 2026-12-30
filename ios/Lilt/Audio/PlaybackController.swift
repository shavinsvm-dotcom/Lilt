import AVFoundation
import Foundation
import MediaPlayer
import Observation
import UIKit

/// The player: AVPlayer stream playback plus the queue, shuffle, repeat,
/// radio continuation, failure skipping and Now Playing integration.
@Observable
@MainActor
final class PlaybackController {
    private(set) var state: PlaybackState = .idle
    private(set) var currentTrack: Track?
    private(set) var queue: [Track] = []
    private(set) var queueIndex = -1
    private(set) var currentTime: Double = 0
    private(set) var duration: Double = 0
    private(set) var isRadioLoading = false
    var shuffleEnabled = false
    var repeatMode: RepeatMode = .off

    @ObservationIgnored private let player = AVPlayer()
    @ObservationIgnored private let catalog: MusicCatalog
    @ObservationIgnored private let library: Library
    @ObservationIgnored private let toast: ToastCenter
    @ObservationIgnored private var timeObserver: Any?
    @ObservationIgnored private var endObserver: NSObjectProtocol?
    @ObservationIgnored private var failureObserver: NSObjectProtocol?
    @ObservationIgnored private var interruptionObserver: NSObjectProtocol?
    @ObservationIgnored private var routeObserver: NSObjectProtocol?
    @ObservationIgnored private var wasPlayingBeforeInterruption = false
    @ObservationIgnored private var retriedCurrentTrack = false
    @ObservationIgnored private var skipStreak = 0
    @ObservationIgnored private var radioTask: Task<Void, Never>?
    @ObservationIgnored private var artworkTask: Task<Void, Never>?

    init(catalog: MusicCatalog, library: Library, toast: ToastCenter) {
        self.catalog = catalog
        self.library = library
        self.toast = toast
        configureAudioSession()
        observePlayer()
        observeSystemEvents()
        configureRemoteCommands()
    }

    deinit {
        if let timeObserver { player.removeTimeObserver(timeObserver) }
        let center = NotificationCenter.default
        [endObserver, failureObserver, interruptionObserver, routeObserver]
            .compactMap { $0 }
            .forEach { center.removeObserver($0) }
    }

    // MARK: Public transport

    /// Plays `track` with `tracks` as the queue.
    func play(_ track: Track, in tracks: [Track]) {
        let list = tracks.isEmpty ? [track] : tracks
        queue = list
        queueIndex = list.firstIndex { $0.id == track.id } ?? 0
        skipStreak = 0
        startCurrentTrack()
    }

    func togglePlay() {
        guard currentTrack != nil else { return }
        switch state {
        case .playing:
            player.pause()
            state = .paused
            updateNowPlaying()
        case .paused:
            if duration > 0, currentTime >= duration - 0.05 { seek(to: 0) }
            skipStreak = 0
            retriedCurrentTrack = false
            player.play()
            state = .playing
            updateNowPlaying()
        case .loading:
            player.pause()
            state = .paused
            updateNowPlaying()
        case .idle:
            if !queue.isEmpty { startCurrentTrack() }
        }
    }

    func playNext() {
        guard currentTrack != nil else { return }
        if let next = nextIndex(wrapping: repeatMode == .all) {
            playFromQueue(at: next)
        } else {
            loadRadioNext()
        }
    }

    func playPrevious() {
        guard currentTrack != nil else { return }
        if currentTime > 3 || queueIndex <= 0 {
            seek(to: 0)
            return
        }
        playFromQueue(at: queueIndex - 1)
    }

    func seek(to seconds: Double) {
        guard currentTrack != nil else { return }
        let upper = duration > 0 ? duration : seconds
        let clamped = min(max(0, seconds), upper)
        player.seek(to: CMTime(seconds: clamped, preferredTimescale: 600))
        currentTime = clamped
        updateNowPlaying()
    }

    func toggleShuffle() {
        shuffleEnabled.toggle()
    }

    func cycleRepeat() {
        switch repeatMode {
        case .off: repeatMode = .all
        case .all: repeatMode = .one
        case .one: repeatMode = .off
        }
    }

    // MARK: Queue editing

    func jump(to id: String) {
        guard let index = queue.firstIndex(where: { $0.id == id }), index != queueIndex else { return }
        playFromQueue(at: index)
    }

    func addToQueue(_ track: Track) {
        guard !queue.contains(where: { $0.id == track.id }) else {
            toast.show("Already in the queue")
            return
        }
        queue.append(track)
    }

    func playNextInQueue(_ track: Track) {
        guard currentTrack != nil, queueIndex >= 0, queueIndex < queue.count else {
            play(track, in: [track])
            return
        }
        if let existing = queue.firstIndex(where: { $0.id == track.id }) {
            if existing == queueIndex {
                toast.show("Already playing")
                return
            }
            queue.remove(at: existing)
            if existing < queueIndex { queueIndex -= 1 }
        }
        let insertAt = min(queueIndex + 1, queue.count)
        queue.insert(track, at: insertAt)
        toast.show("Playing next: \(track.title)")
    }

    func removeFromQueue(id: String) {
        guard let index = queue.firstIndex(where: { $0.id == id }) else { return }
        guard index != queueIndex else {
            toast.show("This song is playing now")
            return
        }
        queue.remove(at: index)
        if index < queueIndex { queueIndex -= 1 }
    }

    func clearQueue() {
        if let current = currentTrack, queue.indices.contains(queueIndex) {
            queue = [current]
            queueIndex = 0
        } else {
            queue = []
            queueIndex = -1
        }
    }

    // MARK: Loading and advancing

    private func startCurrentTrack() {
        guard queue.indices.contains(queueIndex) else { return }
        let track = queue[queueIndex]
        currentTrack = track
        retriedCurrentTrack = false
        currentTime = 0
        duration = track.duration ?? 30
        library.addRecent(track)
        library.recordPlay(track)
        loadTrackForPlayback(track)
    }

    private func loadTrackForPlayback(_ track: Track) {
        guard let url = track.preview else {
            handlePlaybackFailure()
            return
        }
        state = .loading
        player.replaceCurrentItem(with: AVPlayerItem(url: url))
        player.play()
        state = .playing
        updateNowPlaying()
    }

    private func playFromQueue(at index: Int) {
        guard queue.indices.contains(index) else { return }
        queueIndex = index
        startCurrentTrack()
    }

    private func nextIndex(wrapping: Bool) -> Int? {
        guard !queue.isEmpty, queueIndex >= 0, queueIndex < queue.count else { return nil }
        if shuffleEnabled, queue.count > 1 {
            var index = queueIndex
            while index == queueIndex { index = Int.random(in: 0..<queue.count) }
            return index
        }
        if queueIndex + 1 < queue.count { return queueIndex + 1 }
        if wrapping { return 0 }
        return nil
    }

    /// Called when the current item plays to its end.
    private func advanceAfterEnd() {
        guard currentTrack != nil else { return }
        skipStreak = 0
        if repeatMode == .one {
            seek(to: 0)
            skipStreak = 0
            retriedCurrentTrack = false
            player.play()
            state = .playing
            updateNowPlaying()
            return
        }
        if let next = nextIndex(wrapping: repeatMode == .all) {
            playFromQueue(at: next)
        } else {
            loadRadioNext()
        }
    }

    /// Appends radio tracks at the end of the queue. When the queue stays empty
    /// the player stops cleanly and shows the desktop app's message.
    private func loadRadioNext() {
        guard !isRadioLoading, let seed = currentTrack else {
            finishWithoutNext()
            return
        }
        isRadioLoading = true
        radioTask = Task { [weak self] in
            guard let self else { return }
            defer { self.isRadioLoading = false }
            do {
                let found = try await self.catalog.radio(seed: seed, limit: 15)
                guard self.currentTrack?.id == seed.id else { return }
                let existing = Set(self.queue.map(\.id))
                let fresh = found.filter { !existing.contains($0.id) }
                if !fresh.isEmpty {
                    self.queue.append(contentsOf: fresh)
                    if self.state == .playing || self.currentTime >= self.duration - 0.05,
                       self.queueIndex + 1 < self.queue.count {
                        self.playFromQueue(at: self.queueIndex + 1)
                    }
                    return
                }
                self.finishWithoutNext()
            } catch {
                guard self.currentTrack?.id == seed.id else { return }
                self.finishWithoutNext()
            }
        }
    }

    private func finishWithoutNext() {
        guard currentTrack != nil else { return }
        player.pause()
        state = .paused
        seek(to: 0)
        toast.show("Queue is empty.")
    }

    /// One retry with a fresh item, then skip up to three unplayable tracks.
    private func handlePlaybackFailure() {
        guard let track = currentTrack else { return }
        if !retriedCurrentTrack {
            retriedCurrentTrack = true
            loadTrackForPlayback(track)
            return
        }
        player.pause()
        if skipStreak < 3, let next = nextIndex(wrapping: repeatMode == .all), next != queueIndex {
            skipStreak += 1
            toast.show("Skipped \(track.title) · not playable")
            retriedCurrentTrack = false
            playFromQueue(at: next)
            return
        }
        state = .paused
        updateNowPlaying()
        toast.show("Could not play")
    }

    // MARK: Player observation

    private func observePlayer() {
        timeObserver = player.addPeriodicTimeObserver(
            forInterval: CMTime(seconds: 0.25, preferredTimescale: 600),
            queue: .main
        ) { [weak self] time in
            let seconds = time.seconds
            Task { @MainActor [weak self] in self?.tick(at: seconds) }
        }

        let center = NotificationCenter.default
        endObserver = center.addObserver(
            forName: AVPlayerItem.didPlayToEndTimeNotification,
            object: nil,
            queue: .main
        ) { [weak self] note in
            let item = note.object as? AVPlayerItem
            Task { @MainActor [weak self] in self?.itemEnded(item) }
        }
        failureObserver = center.addObserver(
            forName: AVPlayerItem.failedToPlayToEndTimeNotification,
            object: nil,
            queue: .main
        ) { [weak self] note in
            let item = note.object as? AVPlayerItem
            Task { @MainActor [weak self] in self?.itemFailed(item) }
        }
    }

    private func tick(at seconds: Double) {
        guard currentTrack != nil else { return }
        if state == .playing || state == .loading, let item = player.currentItem, item.status == .failed {
            handlePlaybackFailure()
            return
        }
        if state == .playing, seconds.isFinite {
            let upper = duration > 0 ? duration : seconds
            currentTime = max(0, min(seconds, upper))
        }
        if let itemDuration = player.currentItem?.duration.seconds, itemDuration.isFinite, itemDuration > 0 {
            if abs(itemDuration - duration) > 0.05 {
                duration = itemDuration
                updateNowPlaying()
            }
        }
    }

    private func itemEnded(_ item: AVPlayerItem?) {
        guard let item, item === player.currentItem else { return }
        currentTime = duration
        updateNowPlaying()
        advanceAfterEnd()
    }

    private func itemFailed(_ item: AVPlayerItem?) {
        guard let item, item === player.currentItem else { return }
        handlePlaybackFailure()
    }

    // MARK: Audio session and system events

    private func configureAudioSession() {
        let session = AVAudioSession.sharedInstance()
        do {
            try session.setCategory(.playback, mode: .default)
            try session.setActive(true)
        } catch {
            toast.show("Audio is not available right now.")
        }
    }

    private func observeSystemEvents() {
        let center = NotificationCenter.default
        interruptionObserver = center.addObserver(
            forName: AVAudioSession.interruptionNotification,
            object: AVAudioSession.sharedInstance(),
            queue: .main
        ) { [weak self] note in
            let typeValue = note.userInfo?[AVAudioSessionInterruptionTypeKey] as? UInt
            let optionValue = note.userInfo?[AVAudioSessionInterruptionOptionKey] as? UInt
            Task { @MainActor [weak self] in
                self?.handleInterruption(typeValue: typeValue, optionValue: optionValue)
            }
        }
        routeObserver = center.addObserver(
            forName: AVAudioSession.routeChangeNotification,
            object: AVAudioSession.sharedInstance(),
            queue: .main
        ) { [weak self] note in
            let reasonValue = note.userInfo?[AVAudioSessionRouteChangeReasonKey] as? UInt
            Task { @MainActor [weak self] in
                self?.handleRouteChange(reasonValue: reasonValue)
            }
        }
    }

    private func handleInterruption(typeValue: UInt?, optionValue: UInt?) {
        guard let typeValue, let type = AVAudioSession.InterruptionType(rawValue: typeValue) else { return }
        switch type {
        case .began:
            wasPlayingBeforeInterruption = state == .playing
            if state == .playing {
                player.pause()
                state = .paused
                updateNowPlaying()
            }
        case .ended:
            let options = AVAudioSession.InterruptionOptions(rawValue: optionValue ?? 0)
            if options.contains(.shouldResume), wasPlayingBeforeInterruption, currentTrack != nil, state == .paused {
                player.play()
                state = .playing
                updateNowPlaying()
            }
        @unknown default:
            break
        }
    }

    private func handleRouteChange(reasonValue: UInt?) {
        guard let reasonValue,
              let reason = AVAudioSession.RouteChangeReason(rawValue: reasonValue) else { return }
        if reason == .oldDeviceUnavailable, state == .playing {
            player.pause()
            state = .paused
            updateNowPlaying()
        }
    }

    // MARK: Now Playing and remote commands

    private func configureRemoteCommands() {
        let commands = MPRemoteCommandCenter.shared()
        commands.playCommand.addTarget { [weak self] _ in
            Task { @MainActor [weak self] in
                guard let self, self.state == .paused else { return }
                self.togglePlay()
            }
            return .success
        }
        commands.pauseCommand.addTarget { [weak self] _ in
            Task { @MainActor [weak self] in
                guard let self, self.state == .playing else { return }
                self.togglePlay()
            }
            return .success
        }
        commands.togglePlayPauseCommand.addTarget { [weak self] _ in
            Task { @MainActor [weak self] in self?.togglePlay() }
            return .success
        }
        commands.nextTrackCommand.addTarget { [weak self] _ in
            Task { @MainActor [weak self] in self?.playNext() }
            return .success
        }
        commands.previousTrackCommand.addTarget { [weak self] _ in
            Task { @MainActor [weak self] in self?.playPrevious() }
            return .success
        }
        commands.changePlaybackPositionCommand.addTarget { [weak self] event in
            guard let positionEvent = event as? MPChangePlaybackPositionCommandEvent else {
                return .commandFailed
            }
            let target = positionEvent.positionTime
            Task { @MainActor [weak self] in self?.seek(to: target) }
            return .success
        }
    }

    private func updateNowPlaying() {
        guard let track = currentTrack else {
            MPNowPlayingInfoCenter.default().nowPlayingInfo = nil
            return
        }
        let info: [String: Any] = [
            MPMediaItemPropertyTitle: track.title,
            MPMediaItemPropertyArtist: track.artist,
            MPMediaItemPropertyAlbumTitle: track.album ?? "",
            MPMediaItemPropertyPlaybackDuration: duration,
            MPNowPlayingInfoPropertyElapsedPlaybackTime: currentTime,
            MPNowPlayingInfoPropertyPlaybackRate: state == .playing ? 1.0 : 0.0,
        ]
        MPNowPlayingInfoCenter.default().nowPlayingInfo = info
        loadArtwork(for: track)
    }

    private func loadArtwork(for track: Track) {
        artworkTask?.cancel()
        guard let url = track.artworkURL else { return }
        artworkTask = Task { [weak self] in
            guard let (data, _) = try? await URLSession.shared.data(from: url),
                  let image = UIImage(data: data) else { return }
            guard !Task.isCancelled, let self, self.currentTrack?.id == track.id else { return }
            var info = MPNowPlayingInfoCenter.default().nowPlayingInfo ?? [:]
            info[MPMediaItemPropertyArtwork] = MPMediaItemArtwork(boundsSize: image.size) { _ in image }
            MPNowPlayingInfoCenter.default().nowPlayingInfo = info
        }
    }
}
