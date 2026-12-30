import SwiftUI

/// Line-synced lyrics: the active line is centred and scaled, tap a line to seek.
struct SyncedLyricsView: View {
    let lines: [LyricLine]
    @Environment(PlaybackController.self) private var player
    @Environment(LyricsLoader.self) private var loader
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    var body: some View {
        ScrollViewReader { proxy in
            ScrollView {
                LazyVStack(alignment: .leading, spacing: 0) {
                    ForEach(lines) { line in
                        Button {
                            seek(to: line)
                        } label: {
                            LyricLineView(text: line.text, isActive: line.id == activeLineID)
                        }
                        .buttonStyle(.plain)
                        .id(line.id)
                        .accessibilityLabel(line.text)
                        .accessibilityHint("Plays this part of the song")
                    }
                }
                .padding(.horizontal, 4)
                .padding(.vertical, 120)
            }
            .scrollIndicators(.hidden)
            .lyricsEdgeFade()
            .onChange(of: activeLineID) { _, newID in
                scroll(proxy, to: newID, animated: !reduceMotion)
            }
            .task(id: lines.first?.id) {
                try? await Task.sleep(for: .milliseconds(60))
                guard !Task.isCancelled else { return }
                scroll(proxy, to: activeLineID, animated: false)
            }
        }
    }

    /// First line with `time <= current + offset + 0.12`, like the desktop app.
    private var activeLineID: Int {
        let t = player.currentTime + loader.offset + 0.12
        var id = lines.first?.id ?? 0
        for line in lines {
            guard let time = line.time else { continue }
            if time <= t { id = line.id } else { break }
        }
        return id
    }

    private func scroll(_ proxy: ScrollViewProxy, to id: Int, animated: Bool) {
        guard lines.contains(where: { $0.id == id }) else { return }
        if animated {
            withAnimation(Motion.smooth) {
                proxy.scrollTo(id, anchor: .center)
            }
        } else {
            proxy.scrollTo(id, anchor: .center)
        }
    }

    private func seek(to line: LyricLine) {
        guard let time = line.time else { return }
        player.seek(to: time - loader.offset)
    }
}
