import SwiftUI

/// Picks the right lyrics view for the loader state.
struct LyricsContent: View {
    @Environment(LyricsLoader.self) private var loader

    var body: some View {
        switch loader.state {
        case .idle, .loading:
            LyricsStatusView(title: "Finding lyrics…", showsSpinner: true)
        case .ready(let payload):
            if payload.instrumental {
                LyricsStatusView(title: "Instrumental", showsSpinner: false)
            } else if payload.lines.isEmpty {
                LyricsStatusView(title: "No lyrics for this song.", showsSpinner: false)
            } else if payload.synced {
                SyncedLyricsView(lines: payload.lines)
            } else {
                PlainLyricsView(lines: payload.lines)
            }
        case .empty:
            LyricsStatusView(title: "No lyrics for this song.", showsSpinner: false)
        case .failed(let message):
            LyricsStatusView(title: message, showsSpinner: false, retry: retry)
        }
    }

    private func retry() {
        loader.retry()
    }
}
