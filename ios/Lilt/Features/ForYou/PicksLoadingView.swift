import SwiftUI

struct PicksLoadingView: View {
    var body: some View {
        VStack(spacing: 10) {
            ProgressView()
                .tint(.white)
            Text("Finding picks…")
                .font(.subheadline)
                .foregroundStyle(Theme.muted)
        }
        .frame(maxWidth: .infinity)
        .padding(.top, 48)
    }
}
