import SwiftUI

/// Loading, empty, instrumental and error states of the lyrics panel.
struct LyricsStatusView: View {
    let title: String
    let showsSpinner: Bool
    var retry: (() -> Void)?

    var body: some View {
        VStack(spacing: 10) {
            if showsSpinner {
                ProgressView()
                    .tint(.white)
            }
            Text(title)
                .font(.subheadline)
                .foregroundStyle(Theme.muted)
                .multilineTextAlignment(.center)
            if let retry {
                Button("Try again", action: retry)
                    .font(.footnote.weight(.semibold))
                    .foregroundStyle(Theme.ink)
                    .padding(.horizontal, 14)
                    .padding(.vertical, 8)
                    .glassPanel(cornerRadius: 16)
            }
        }
        .padding(.horizontal, 24)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
    }
}
