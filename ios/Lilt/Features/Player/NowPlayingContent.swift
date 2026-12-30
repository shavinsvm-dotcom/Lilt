import SwiftUI

struct NowPlayingContent: View {
    let track: Track
    let onClose: () -> Void
    let onShowQueue: () -> Void

    var body: some View {
        VStack(spacing: 10) {
            NowPlayingHeader(onClose: onClose, onQueue: onShowQueue)
            CoverImage(url: track.artworkURL, cornerRadius: 24, symbolSize: 44)
                .frame(maxWidth: 300)
                .padding(.horizontal, 32)
                .shadow(color: .black.opacity(0.45), radius: 28, y: 14)
            VStack(spacing: 3) {
                Text(track.title)
                    .font(.title3.weight(.semibold))
                    .lineLimit(1)
                    .foregroundStyle(Theme.ink)
                Text(track.artist)
                    .font(.subheadline)
                    .lineLimit(1)
                    .foregroundStyle(Theme.muted)
            }
            .padding(.horizontal, 24)
            LyricsView()
                .frame(maxWidth: .infinity, maxHeight: .infinity)
            NowPlayingProgress()
                .padding(.horizontal, 8)
            NowPlayingControls()
                .padding(.horizontal, 4)
        }
        .padding(.horizontal, 20)
        .padding(.bottom, 8)
        .frame(maxWidth: 560)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
    }
}
