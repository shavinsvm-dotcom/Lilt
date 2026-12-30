import Foundation

struct LyricLine: Identifiable, Hashable, Sendable {
    let id: Int
    let time: Double?
    let text: String
}

struct ParsedLyrics: Equatable, Sendable {
    let lines: [LyricLine]
    let synced: Bool
}

/// Parses LRC text ([mm:ss.xx] line tags, <mm:ss.xx> word tags) and plain text.
/// Port of parseLyrics() from the desktop lyrics service, line level only.
enum LRCParser {
    private static let lineTimestamp = try! NSRegularExpression(
        pattern: #"\[(\d{1,3}):(\d{2})(?:\.(\d{1,3}))?\]"#
    )
    private static let wordTimestamp = try! NSRegularExpression(
        pattern: #"<(\d{1,3}):(\d{2})(?:\.(\d{1,3}))?>"#
    )

    static func parse(_ raw: String) -> ParsedLyrics {
        let normalized = raw.replacing("\r\n", with: "\n").replacing("\r", with: "\n")
        var timed: [(time: Double, text: String)] = []
        var plain: [String] = []

        for rawLine in normalized.split(separator: "\n", omittingEmptySubsequences: false) {
            let line = String(rawLine).trimmingCharacters(in: .whitespaces)
            if line.isEmpty {
                if !plain.isEmpty { plain.append("") }
                continue
            }
            let full = NSRange(location: 0, length: (line as NSString).length)
            let matches = lineTimestamp.matches(in: line, range: full)
            if matches.isEmpty {
                if !line.hasPrefix("[") { plain.append(line) }
                continue
            }
            let withoutLineTags = lineTimestamp.stringByReplacingMatches(
                in: line, range: full, withTemplate: ""
            )
            let withoutWordTags = wordTimestamp.stringByReplacingMatches(
                in: withoutLineTags,
                range: NSRange(location: 0, length: (withoutLineTags as NSString).length),
                withTemplate: ""
            )
            let text = withoutWordTags.trimmingCharacters(in: .whitespaces)
            guard !text.isEmpty else { continue }
            for match in matches {
                timed.append((timestamp(match, in: line), text))
            }
        }

        if !timed.isEmpty {
            let sorted = timed.sorted { $0.time < $1.time }
            let lines = sorted.enumerated().map { index, item in
                LyricLine(id: index, time: item.time, text: item.text)
            }
            return ParsedLyrics(lines: lines, synced: true)
        }

        while plain.first?.isEmpty == true { plain.removeFirst() }
        while plain.last?.isEmpty == true { plain.removeLast() }
        let lines = plain.enumerated().map { index, text in
            LyricLine(id: index, time: nil, text: text)
        }
        return ParsedLyrics(lines: lines, synced: false)
    }

    private static func timestamp(_ match: NSTextCheckingResult, in line: String) -> Double {
        let ns = line as NSString
        let minutes = Double(ns.substring(with: match.range(at: 1))) ?? 0
        let seconds = Double(ns.substring(with: match.range(at: 2))) ?? 0
        var value = minutes * 60 + seconds
        if match.range(at: 3).location != NSNotFound {
            let fraction = ns.substring(with: match.range(at: 3))
            if let parsed = Double("0." + fraction) { value += parsed }
        }
        return value
    }
}
