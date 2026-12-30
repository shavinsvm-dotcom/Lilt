import SwiftUI

struct PlaylistCard: View {
    let playlist: Playlist

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            CoverImage(url: playlist.tracks.first?.artworkURL, cornerRadius: 18, symbolSize: 30)
                .aspectRatio(1, contentMode: .fit)
                .shadow(color: .black.opacity(0.3), radius: 10, y: 5)
            Text(playlist.name)
                .font(.subheadline.weight(.semibold))
                .lineLimit(1)
                .foregroundStyle(Theme.ink)
            Text(playlist.tracks.count == 1 ? "1 song" : "\(playlist.tracks.count) songs")
                .font(.caption)
                .foregroundStyle(Theme.muted)
        }
        .accessibilityElement(children: .combine)
        .accessibilityLabel("\(playlist.name), \(playlist.tracks.count) songs")
    }
}
