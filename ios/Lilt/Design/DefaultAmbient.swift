import SwiftUI

/// Calm dark colour field used before any cover has loaded.
struct DefaultAmbient: View {
    var body: some View {
        ZStack {
            Color.black
            EllipticalGradient(
                colors: [Color(red: 0.16, green: 0.22, blue: 0.34).opacity(0.8), .clear],
                center: UnitPoint(x: 0.2, y: 0.15),
                startRadiusFraction: 0,
                endRadiusFraction: 0.8
            )
            EllipticalGradient(
                colors: [Color(red: 0.28, green: 0.18, blue: 0.34).opacity(0.8), .clear],
                center: UnitPoint(x: 0.85, y: 0.25),
                startRadiusFraction: 0,
                endRadiusFraction: 0.7
            )
            EllipticalGradient(
                colors: [Color(red: 0.14, green: 0.28, blue: 0.26).opacity(0.8), .clear],
                center: UnitPoint(x: 0.5, y: 0.95),
                startRadiusFraction: 0,
                endRadiusFraction: 0.75
            )
        }
        .ignoresSafeArea()
    }
}
