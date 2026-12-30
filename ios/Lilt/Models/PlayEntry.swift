import Foundation

/// One entry of the play history used to build "For you" seeds.
struct PlayEntry: Codable, Equatable, Sendable {
    var count: Int
    var last: TimeInterval
    var track: Track
}
