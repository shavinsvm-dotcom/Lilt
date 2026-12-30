import Foundation
@testable import Lilt

enum TestSupport {
    static func track(
        _ id: String,
        title: String? = nil,
        artist: String = "Artist"
    ) -> Track {
        Track(
            id: id,
            title: title ?? "Title \(id)",
            artist: artist,
            artwork: nil,
            album: nil,
            duration: 180,
            previewURL: nil
        )
    }

    static func tempFileURL() -> URL {
        FileManager.default.temporaryDirectory
            .appending(path: "lilt-test-\(UUID().uuidString).json")
    }
}
