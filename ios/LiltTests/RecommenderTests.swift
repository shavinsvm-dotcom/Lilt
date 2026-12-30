import XCTest
@testable import Lilt

@MainActor
final class RecommenderTests: XCTestCase {
    func testSeedsPickTopWeightedArtistsOnceEach() {
        let library = Library(fileURL: TestSupport.tempFileURL())
        let a = TestSupport.track("A", artist: "Artist X")
        let b = TestSupport.track("B", artist: "Artist X")
        let c = TestSupport.track("C", artist: "Artist Y")
        let d = TestSupport.track("D", artist: "Artist Z")
        library.toggleSaved(a)
        library.toggleSaved(d)
        library.store.playlists = [Playlist(id: "p1", name: "Mix", createdAt: 0, tracks: [b])]
        library.addRecent(c)
        library.recordPlay(c)

        let recommender = Recommender(catalog: MockCatalog(), library: library)
        let seeds = recommender.seeds()
        XCTAssertEqual(seeds.map(\.id), ["A", "D", "C"])
    }

    func testLoadBuildsSectionsAndCapsTracks() async {
        let library = Library(fileURL: TestSupport.tempFileURL())
        let seed = TestSupport.track("s1", artist: "Alpha")
        library.toggleSaved(seed)
        let radio = [seed, TestSupport.track("k1")] + (1...13).map { TestSupport.track("n\($0)") }
        let recommender = Recommender(catalog: MockCatalog(radioResults: ["s1": radio]), library: library)

        await recommender.load()

        XCTAssertEqual(recommender.status, .ready)
        XCTAssertEqual(recommender.sections.first?.title, "Made for you")
        XCTAssertEqual(recommender.sections.first?.tracks.count, 12)

        let alpha = recommender.sections.first { $0.title == "More like Alpha" }
        XCTAssertNotNil(alpha)
        XCTAssertEqual(alpha?.tracks.count, 12)
        XCTAssertEqual(alpha?.tracks.map(\.id), (1...12).map { "n\($0)" })
        XCTAssertFalse(alpha?.tracks.contains { $0.id == seed.id || $0.id == "k1" } ?? true)
    }

    func testLoadWithoutSeedsIsEmpty() async {
        let library = Library(fileURL: TestSupport.tempFileURL())
        let recommender = Recommender(catalog: MockCatalog(), library: library)

        await recommender.load()

        XCTAssertEqual(recommender.status, .empty)
        XCTAssertTrue(recommender.sections.isEmpty)
    }

    func testLoadFailureReportsError() async {
        let library = Library(fileURL: TestSupport.tempFileURL())
        library.toggleSaved(TestSupport.track("s1"))
        let recommender = Recommender(catalog: MockCatalog(fails: true), library: library)

        await recommender.load()

        XCTAssertEqual(recommender.status, .error("Could not load picks right now."))
        XCTAssertTrue(recommender.sections.isEmpty)
    }
}
