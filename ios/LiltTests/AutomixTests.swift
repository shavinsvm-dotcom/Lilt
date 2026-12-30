import XCTest
@testable import Lilt

final class AutomixTests: XCTestCase {
    private static let sampleRate = 22_050.0

    private func clickTrack(bpm: Double, seconds: Double) -> [Float] {
        let sampleRate = Self.sampleRate
        var samples = [Float](repeating: 0, count: Int(sampleRate * seconds))
        let beat = 60.0 / bpm
        var start = 0.25
        while start < seconds - 0.1 {
            let offset = Int(start * sampleRate)
            for n in 0..<441 {
                let envelope = exp(-Double(n) / 70)
                let value = 0.9 * envelope * sin(2 * .pi * 1000 * Double(n) / sampleRate)
                if offset + n < samples.count {
                    samples[offset + n] += Float(value)
                }
            }
            start += beat
        }
        return samples
    }

    func testDetectsTempoFromClicks() throws {
        for bpm in [70.0, 100.0, 120.0] {
            let analysis = try XCTUnwrap(
                Automix.analyzeSamples(mono: clickTrack(bpm: bpm, seconds: 10), sampleRate: Self.sampleRate),
                "No analysis for \(bpm) BPM"
            )
            XCTAssertEqual(analysis.version, 2)
            XCTAssertEqual(analysis.bpm, bpm, accuracy: 1.0)
            XCTAssertGreaterThan(analysis.confidence, 0)
            XCTAssertGreaterThan(analysis.beatPeriod, 0)
        }
    }

    private func analysis(bpm: Double, firstBeat: Double = 0.25) -> Automix.Analysis {
        Automix.Analysis(
            version: 2,
            bpm: bpm,
            beatPeriod: 60 / bpm,
            firstBeat: firstBeat,
            offset: firstBeat,
            duration: 200,
            confidence: 0.5,
            key: nil
        )
    }

    func testPlanBlendRejectsShortTracks() {
        let a = analysis(bpm: 120)
        let b = analysis(bpm: 121, firstBeat: 0.1)
        XCTAssertNil(Automix.planBlend(a: a, b: b, duration: 20, currentTime: 0))
        XCTAssertNil(Automix.planBlend(a: nil, b: b, duration: 200, currentTime: 0))
        XCTAssertNil(Automix.planBlend(a: a, b: b, duration: 200, currentTime: 191))
    }

    func testPlanBlendLaysOutBarGrid() throws {
        let a = analysis(bpm: 120)
        let b = analysis(bpm: 121, firstBeat: 0.1)
        let plan = try XCTUnwrap(Automix.planBlend(a: a, b: b, duration: 200, currentTime: 10))
        XCTAssertEqual(plan.mixStart, 190.25, accuracy: 0.001)
        XCTAssertEqual(plan.mixEnd, 198.25, accuracy: 0.001)
        XCTAssertEqual(plan.blendSeconds, 8.0, accuracy: 0.001)
        XCTAssertEqual(plan.blendBars, 4)
        XCTAssertEqual(plan.blendBeats, 16)
        XCTAssertEqual(plan.rateB, 120.0 / 121.0, accuracy: 1e-9)
        XCTAssertTrue(plan.rateMatched)
        XCTAssertEqual(plan.inStart, 0.1, accuracy: 0.001)
        XCTAssertEqual(plan.tempoA, 120)
        XCTAssertEqual(plan.tempoB, 121)
    }

    func testPlanBlendHalvesBarsForShortTracks() throws {
        let a = analysis(bpm: 120)
        let b = analysis(bpm: 120)
        let plan = try XCTUnwrap(Automix.planBlend(a: a, b: b, duration: 50, currentTime: 10))
        XCTAssertEqual(plan.blendBars, 2)
        XCTAssertEqual(plan.blendSeconds, 4.0, accuracy: 0.001)
        XCTAssertEqual(plan.mixStart, 44.25, accuracy: 0.001)
        XCTAssertEqual(plan.mixEnd, 48.25, accuracy: 0.001)
    }

    func testNormalizeBPM() {
        XCTAssertEqual(Automix.normalizeBPM(60), 120)
        XCTAssertEqual(Automix.normalizeBPM(45), 90)
        XCTAssertEqual(Automix.normalizeBPM(200), 100)
        XCTAssertEqual(Automix.normalizeBPM(120), 120)
    }
}
