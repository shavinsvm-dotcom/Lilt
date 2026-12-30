import SwiftUI

/// Floating toast. Reads the toast center from the environment and fades in
/// when a new message arrives.
struct ToastView: View {
    @Environment(ToastCenter.self) private var toast
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    var body: some View {
        Group {
            if let message = toast.message {
                Text(message)
                    .font(.subheadline.weight(.medium))
                    .foregroundStyle(Theme.ink)
                    .multilineTextAlignment(.center)
                    .padding(.horizontal, 16)
                    .padding(.vertical, 10)
                    .glassPanel(cornerRadius: 18)
                    .transition(reduceMotion ? .opacity : .move(edge: .top).combined(with: .opacity))
                    .padding(.horizontal, 24)
            }
        }
        .animation(reduceMotion ? Motion.fade : Motion.quick, value: toast.message)
        .frame(maxWidth: .infinity, alignment: .center)
        .allowsHitTesting(false)
        .accessibilityElement(children: .combine)
    }
}
