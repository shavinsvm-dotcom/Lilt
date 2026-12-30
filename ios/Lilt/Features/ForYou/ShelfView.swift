import SwiftUI

/// One "For you" shelf: a title, "Play all" and a horizontal rail of cards.
struct ShelfView: View {
    @Environment(PlaybackController.self) private var player
    let section: Recommender.Section

    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            HStack {
                Text(section.title)
                    .font(.title3.weight(.semibold))
                    .foregroundStyle(Theme.ink)
                Spacer()
                if let first = section.tracks.first {
                    Button("Play all", systemImage: "play.fill") {
                        player.play(first, in: section.tracks)
                    }
                    .font(.caption.weight(.semibold))
                    .foregroundStyle(Theme.ink)
                    .padding(.horizontal, 12)
                    .padding(.vertical, 7)
                    .glassPanel(cornerRadius: 16)
                    .buttonStyle(PressScaleButtonStyle(pressedScale: 0.95))
                }
            }
            ScrollView(.horizontal) {
                LazyHStack(spacing: 14) {
                    ForEach(section.tracks) { track in
                        TrackCard(track: track) {
                            player.play(track, in: section.tracks)
                        }
                    }
                }
                .padding(.vertical, 4)
            }
            .scrollIndicators(.hidden)
        }
    }
}
