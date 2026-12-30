import XCTest
@testable import Lilt

@MainActor
final class QueueTests: XCTestCase {
    func testAddToQueueSkipsDuplicatesAndClearQueueEmpties() {
        let library = Library(fileURL: TestSupport.tempFileURL())
        let controller = PlaybackController(
            catalog: EmptyCatalog(),
            library: library,
            toast: ToastCenter()
        )
        let first = TestSupport.track("a")
        let second = TestSupport.track("b")

        controller.addToQueue(first)
        controller.addToQueue(first)
        XCTAssertEqual(controller.queue.map(\.id), ["a"])

        controller.addToQueue(second)
        XCTAssertEqual(controller.queue.map(\.id), ["a", "b"])

        controller.clearQueue()
        XCTAssertTrue(controller.queue.isEmpty)
        XCTAssertEqual(controller.queueIndex, -1)
        XCTAssertEqual(controller.state, .idle)
    }

    func testCycleRepeatAndToggleShuffle() {
        let library = Library(fileURL: TestSupport.tempFileURL())
        let controller = PlaybackController(
            catalog: EmptyCatalog(),
            library: library,
            toast: ToastCenter()
        )
        XCTAssertEqual(controller.repeatMode, .off)
        controller.cycleRepeat()
        XCTAssertEqual(controller.repeatMode, .all)
        controller.cycleRepeat()
        XCTAssertEqual(controller.repeatMode, .one)
        controller.cycleRepeat()
        XCTAssertEqual(controller.repeatMode, .off)

        XCTAssertFalse(controller.shuffleEnabled)
        controller.toggleShuffle()
        XCTAssertTrue(controller.shuffleEnabled)
    }
}
