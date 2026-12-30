import Foundation
import Observation

/// Window-level UI state: the visible tab and the player cover.
@Observable
@MainActor
final class AppNavigation {
    var tab: AppTab = .library
    var showsNowPlaying = false
}
