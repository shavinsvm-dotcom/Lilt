import XCTest
@testable import Lilt

final class LRCParserTests: XCTestCase {
    func testParsesLineTimestampsAndSorts() {
        let raw = "[00:10.00]Second\n[00:02.50]First\n[00:20.125]Third"
        let parsed = LRCParser.parse(raw)
        XCTAssertTrue(parsed.synced)
        XCTAssertEqual(parsed.lines.map(\.text), ["First", "Second", "Third"])
        XCTAssertEqual(parsed.lines[0].time ?? 0, 2.5, accuracy: 0.0001)
        XCTAssertEqual(parsed.lines[1].time ?? 0, 10.0, accuracy: 0.0001)
        XCTAssertEqual(parsed.lines[2].time ?? 0, 20.125, accuracy: 0.0001)
    }

    func testStripsWordTagsAndExpandsRepeatedLineStamps() {
        let raw = "[00:05.00]<00:05.00>Hello <00:05.50>world\n[00:09.00][00:12.00]Chorus"
        let parsed = LRCParser.parse(raw)
        XCTAssertTrue(parsed.synced)
        XCTAssertEqual(parsed.lines.count, 3)
        XCTAssertEqual(parsed.lines.map(\.text), ["Hello world", "Chorus", "Chorus"])
        XCTAssertEqual(parsed.lines[0].time ?? 0, 5.0, accuracy: 0.0001)
        XCTAssertEqual(parsed.lines[1].time ?? 0, 9.0, accuracy: 0.0001)
        XCTAssertEqual(parsed.lines[2].time ?? 0, 12.0, accuracy: 0.0001)
    }

    func testSkipsMetadataTagsAndFallsBackToPlainText() {
        let raw = "[ar:Artist]\n[ti:Title]\nJust a line\n\nAnother line\n"
        let parsed = LRCParser.parse(raw)
        XCTAssertFalse(parsed.synced)
        XCTAssertEqual(parsed.lines.map(\.text), ["Just a line", "", "Another line"])
        XCTAssertTrue(parsed.lines.allSatisfy { $0.time == nil })
    }

    func testEmptyInputGivesNoLines() {
        let parsed = LRCParser.parse("   \n\n ")
        XCTAssertFalse(parsed.synced)
        XCTAssertTrue(parsed.lines.isEmpty)
    }
}
