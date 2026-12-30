import Foundation
import Observation

/// Short-lived status messages, shown at the top of the screen.
@Observable
@MainActor
final class ToastCenter {
    private(set) var message: String?

    @ObservationIgnored private var dismissTask: Task<Void, Never>?

    func show(_ text: String) {
        dismissTask?.cancel()
        message = text
        dismissTask = Task { [weak self] in
            try? await Task.sleep(for: .seconds(2.2))
            guard !Task.isCancelled else { return }
            self?.message = nil
        }
    }
}
