import SwiftUI

/// Square cover art with a quiet placeholder when the art is missing or loading.
struct CoverImage: View {
    let url: URL?
    var cornerRadius: Double = 12
    var symbolSize: Double = 18

    var body: some View {
        Color.clear
            .aspectRatio(1, contentMode: .fit)
            .overlay {
                AsyncImage(url: url) { phase in
                    if case .success(let image) = phase {
                        image
                            .resizable()
                            .scaledToFill()
                    } else {
                        ZStack {
                            LinearGradient(
                                colors: [Color.white.opacity(0.14), Color.white.opacity(0.04)],
                                startPoint: .topLeading,
                                endPoint: .bottomTrailing
                            )
                            Image(systemName: "music.note")
                                .font(.system(size: symbolSize, weight: .medium))
                                .foregroundStyle(Theme.muted)
                        }
                    }
                }
            }
            .clipShape(.rect(cornerRadius: cornerRadius))
            .accessibilityHidden(true)
    }
}
