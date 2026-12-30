import SwiftUI

struct NowPlayingHeader: View {
    let onClose: () -> Void
    let onQueue: () -> Void

    var body: some View {
        ZStack {
            Text("Now playing")
                .font(.caption.weight(.semibold))
                .foregroundStyle(Theme.muted)
            HStack {
                Button("Close player", systemImage: "chevron.down", action: onClose)
                    .labelStyle(.iconOnly)
                    .font(.system(size: 17, weight: .semibold))
                    .frame(width: 44, height: 44)
                    .contentShape(.rect)
                Spacer()
                Button("Queue", systemImage: "list.bullet", action: onQueue)
                    .labelStyle(.iconOnly)
                    .font(.system(size: 17, weight: .semibold))
                    .frame(width: 44, height: 44)
                    .contentShape(.rect)
            }
        }
        .foregroundStyle(Theme.ink)
        .buttonStyle(PressScaleButtonStyle(pressedScale: 0.92))
    }
}
