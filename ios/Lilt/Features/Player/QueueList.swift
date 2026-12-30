import SwiftUI

struct QueueList: View {
    @Environment(PlaybackController.self) private var player

    var body: some View {
        Group {
            if player.queue.isEmpty {
                ContentUnavailableView("Queue is empty", systemImage: "list.bullet")
            } else {
                List {
                    ForEach(player.queue) { track in
                        QueueRow(
                            track: track,
                            isCurrent: track.id == player.currentTrack?.id,
                            isPlaying: player.state == .playing,
                            onSelect: { player.jump(to: track.id) }
                        )
                        .listRowBackground(Color.clear)
                        .listRowSeparatorTint(Theme.hairline)
                        .swipeActions(edge: .trailing) {
                            if track.id != player.currentTrack?.id {
                                Button(role: .destructive) {
                                    player.removeFromQueue(id: track.id)
                                } label: {
                                    Label("Remove", systemImage: "trash")
                                }
                            }
                        }
                    }
                }
                .listStyle(.plain)
                .scrollContentBackground(.hidden)
            }
        }
    }
}
