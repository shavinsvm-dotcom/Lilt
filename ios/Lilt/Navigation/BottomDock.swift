import SwiftUI

/// Bottom glass capsule with the four pages.
struct BottomDock: View {
    @Environment(AppNavigation.self) private var navigation
    @Namespace private var pill
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    var body: some View {
        HStack(spacing: 4) {
            ForEach(AppTab.allCases) { tab in
                Button(tab.title, systemImage: tab.symbol) {
                    navigation.tab = tab
                }
                .labelStyle(.iconOnly)
                .font(.system(size: 18, weight: .semibold))
                .foregroundStyle(navigation.tab == tab ? Theme.ink : Theme.muted)
                .frame(maxWidth: .infinity, minHeight: 44)
                .contentShape(.rect)
                .background {
                    if navigation.tab == tab {
                        Capsule()
                            .fill(Color.white.opacity(0.12))
                            .matchedGeometryEffect(id: "dock-pill", in: pill)
                    }
                }
                .accessibilityLabel(tab.title)
                .accessibilityAddTraits(navigation.tab == tab ? .isSelected : [])
            }
        }
        .buttonStyle(PressScaleButtonStyle(pressedScale: 0.94))
        .padding(6)
        .glassPanel(cornerRadius: 27)
        .padding(.horizontal, 16)
        .padding(.bottom, 6)
        .animation(reduceMotion ? nil : Motion.snappy, value: navigation.tab)
    }
}
