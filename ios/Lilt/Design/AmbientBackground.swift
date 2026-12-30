import SwiftUI
import UIKit

/// Full-screen background: a dark, pre-blurred cover behind a shade gradient.
struct AmbientBackground: View {
    let url: URL?
    @State private var image: UIImage?
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    var body: some View {
        ZStack {
            DefaultAmbient()
            if let image {
                Image(uiImage: image)
                    .resizable()
                    .scaledToFill()
                    .scaleEffect(1.3)
                    .frame(maxWidth: .infinity, maxHeight: .infinity)
                    .ignoresSafeArea()
                    .transition(.opacity)
            }
            LinearGradient(
                colors: [
                    Color.black.opacity(0.30),
                    Color.black.opacity(0.55),
                    Color.black.opacity(0.82),
                ],
                startPoint: .top,
                endPoint: .bottom
            )
            .ignoresSafeArea()
        }
        .ignoresSafeArea()
        .task(id: url) {
            guard let url else {
                withAnimation(reduceMotion ? nil : Motion.fade) { image = nil }
                return
            }
            let loaded = await AmbientArtCache.shared.image(for: url)
            guard !Task.isCancelled, let loaded else { return }
            withAnimation(reduceMotion ? nil : .easeInOut(duration: 0.8)) { image = loaded }
        }
    }
}
