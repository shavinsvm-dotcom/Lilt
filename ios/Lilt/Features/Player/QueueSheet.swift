import SwiftUI

/// The play queue: jump to a track, remove tracks, clear the queue.
struct QueueSheet: View {
    @Environment(PlaybackController.self) private var player

    var body: some View {
        NavigationStack {
            QueueList()
                .navigationTitle("Queue")
                .navigationBarTitleDisplayMode(.inline)
                .toolbar {
                    ToolbarItem(placement: .topBarLeading) {
                        Text("^[\(player.queue.count) song](inflect: true)")
                            .font(.footnote)
                            .foregroundStyle(Theme.muted)
                    }
                    ToolbarItem(placement: .topBarTrailing) {
                        Button("Clear queue", systemImage: "trash", action: clearQueue)
                            .labelStyle(.iconOnly)
                            .disabled(player.queue.isEmpty)
                    }
                }
        }
        .presentationDetents([.medium, .large])
        .presentationBackground(.ultraThinMaterial)
        .preferredColorScheme(.dark)
    }

    private func clearQueue() {
        player.clearQueue()
    }
}
