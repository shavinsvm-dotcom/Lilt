import Foundation

/// AutoMix analysis and blend planning: a direct port of automix.js.
/// No audio dependencies. Input for analysis is mono Float PCM at 22 050 Hz.
/// The two-deck playback engine is not ported to iOS yet.
enum Automix {
    static let analysisVersion = 2
    static let frame = 1024
    static let hop = 256
    static let bins = 64
    static let beatsPerBar = 4
    static let minBPM = 65.0
    static let maxBPM = 190.0

    struct Analysis: Codable, Equatable, Sendable {
        var version: Int
        var bpm: Double
        var beatPeriod: Double
        var firstBeat: Double
        var offset: Double
        var duration: Double
        var confidence: Double
        var key: String?
    }

    struct BlendPlan: Equatable, Sendable {
        var mixStart: Double
        var mixEnd: Double
        var blendSeconds: Double
        var blendBars: Int
        var blendBeats: Int
        var inStart: Double
        var rateB: Double
        var tempoA: Double
        var tempoB: Double
        var rateMatched: Bool
    }

    private static func round(_ value: Double, _ digits: Int) -> Double {
        let power = pow(10.0, Double(digits))
        return (value * power).rounded() / power
    }

    // MARK: Onset envelope

    private static func onsetEnvelope(mono: [Float], sampleRate: Double) -> (odf: [Float], fps: Double) {
        let fps = sampleRate / Double(hop)
        let count = (mono.count - frame) / hop + 1
        guard count > 8 else { return ([], fps) }

        var energy = [Float](repeating: 0, count: count)
        for f in 0..<count {
            let off = f * hop
            var sum: Float = 0
            for i in 0..<frame {
                let v = mono[off + i]
                sum += v * v
            }
            energy[f] = sum / Float(frame)
        }
        var flux = [Float](repeating: 0, count: count)
        for f in 1..<count {
            let d = energy[f] - energy[f - 1]
            if d > 0 { flux[f] = d }
        }
        guard let maxFlux = flux.max(), maxFlux > 1e-9 else { return ([], fps) }
        var norm = [Float](repeating: 0, count: count)
        for i in 0..<count { norm[i] = flux[i] / maxFlux }

        var smooth = [Float](repeating: 0, count: count)
        for i in 0..<count {
            let a = i > 0 ? norm[i - 1] : 0
            let c = i + 1 < count ? norm[i + 1] : 0
            smooth[i] = (a + 2 * norm[i] + c) / 4
        }
        var prefix = [Double](repeating: 0, count: count + 1)
        for i in 0..<count { prefix[i + 1] = prefix[i] + Double(smooth[i]) }
        let winFrames = max(3, Int((fps * 0.4).rounded()))
        var out = [Float](repeating: 0, count: count)
        var maxOut: Float = 0
        for i in 0..<count {
            let lo = max(0, i - winFrames)
            let hi = min(count, i + winFrames + 1)
            let mean = (prefix[hi] - prefix[lo]) / Double(hi - lo)
            let v = Double(smooth[i]) - mean
            if v > 0 {
                out[i] = Float(v)
                if Float(v) > maxOut { maxOut = Float(v) }
            }
        }
        if maxOut > 1e-9 {
            for i in 0..<count { out[i] /= maxOut }
        }
        return (out, fps)
    }

    // MARK: Comb score

    private struct CombResult {
        var score: Double
        var contrast: Double
        var offsetFrames: Double
    }

    private static func combScore(_ odf: [Float], _ periodFrames: Double) -> CombResult {
        let n = odf.count
        var hist = [Double](repeating: 0, count: bins)
        var total = 0.0
        for i in 0..<n {
            let v = Double(odf[i])
            if v <= 0 { continue }
            let ph = (Double(i).truncatingRemainder(dividingBy: periodFrames) + periodFrames)
                .truncatingRemainder(dividingBy: periodFrames)
            var bin = Int((ph / periodFrames * Double(bins)).rounded(.down))
            if bin >= bins { bin = bins - 1 }
            hist[bin] += v
            total += v
        }
        var smooth = [Double](repeating: 0, count: bins)
        var best = -1.0
        var bestBin = 0
        for b in 0..<bins {
            smooth[b] = hist[(b + bins - 1) % bins] * 0.25 + hist[b] * 0.5 + hist[(b + 1) % bins] * 0.25
            if smooth[b] > best {
                best = smooth[b]
                bestBin = b
            }
        }
        guard best > 0 else { return CombResult(score: 0, contrast: 0, offsetFrames: 0) }
        let l = smooth[(bestBin + bins - 1) % bins]
        let m = smooth[bestBin]
        let r = smooth[(bestBin + bins + 1) % bins]
        let den = l - 2 * m + r
        let shift = abs(den) > 1e-12 ? max(-0.5, min(0.5, 0.5 * (l - r) / den)) : 0
        let phaseFrac = (Double(bestBin) + 0.5 + shift) / Double(bins)
        let beats = max(1, Double(n) / periodFrames)
        let meanOnBeat = best / beats
        let meanAll = total / Double(max(1, n))
        let wrapped = ((phaseFrac.truncatingRemainder(dividingBy: 1)) + 1)
            .truncatingRemainder(dividingBy: 1)
        return CombResult(
            score: meanOnBeat,
            contrast: meanAll > 0 ? meanOnBeat / meanAll : 0,
            offsetFrames: wrapped * periodFrames
        )
    }

    private static func globalTempo(odf: [Float], fps: Double) -> Double {
        var scores: [(bpm: Double, score: Double)] = []
        var maxScore = 0.0
        var bpm = minBPM
        while bpm <= maxBPM + 1e-9 {
            let periodFrames = fps * 60 / bpm
            if periodFrames >= 4 && periodFrames <= Double(odf.count) / 4 {
                let res = combScore(odf, periodFrames)
                scores.append((bpm, res.score))
                if res.score > maxScore { maxScore = res.score }
            }
            bpm += 0.1
        }
        guard maxScore > 0 else { return 0 }
        for item in scores where item.score >= maxScore * 0.97 { return item.bpm }
        return 0
    }

    private struct Refined {
        var bpm: Double
        var periodFrames: Double
        var offsetFrames: Double
        var score: Double
        var contrast: Double
    }

    private static func refineTempo(odf: [Float], fps: Double, seedBpm: Double) -> Refined? {
        guard seedBpm > 0 else { return nil }
        var best: Refined?
        var bpm = seedBpm - 0.8
        while bpm <= seedBpm + 0.8 + 1e-9 {
            defer { bpm += 0.02 }
            if bpm < minBPM - 8 || bpm > maxBPM + 8 { continue }
            let periodFrames = fps * 60 / bpm
            if periodFrames < 4 || periodFrames > Double(odf.count) / 4 { continue }
            let res = combScore(odf, periodFrames)
            if best == nil || res.score > (best?.score ?? 0) {
                best = Refined(
                    bpm: bpm,
                    periodFrames: periodFrames,
                    offsetFrames: res.offsetFrames,
                    score: res.score,
                    contrast: res.contrast
                )
            }
        }
        return best
    }

    private static func firstBeatFrame(odf: [Float], periodFrames: Double, offsetFrames: Double) -> Double {
        guard let maxValue = odf.max() else { return 0 }
        var first = 0
        for i in 1..<odf.count where odf[i] > maxValue * 0.3 {
            first = i
            break
        }
        var k = ((Double(first) - offsetFrames) / periodFrames).rounded()
        if k < 0 { k = 0 }
        return max(0, offsetFrames + k * periodFrames)
    }

    // MARK: Analysis

    static func analyzeSamples(mono: [Float], sampleRate: Double) -> Analysis? {
        guard !mono.isEmpty, sampleRate > 0, mono.count >= frame * 8 else { return nil }
        let (odf, fps) = onsetEnvelope(mono: mono, sampleRate: sampleRate)
        guard !odf.isEmpty else { return nil }
        let seed = globalTempo(odf: odf, fps: fps)
        guard seed > 0 else { return nil }
        guard let best = refineTempo(odf: odf, fps: fps, seedBpm: seed), best.score > 0 else { return nil }
        let beatFrame = firstBeatFrame(odf: odf, periodFrames: best.periodFrames, offsetFrames: best.offsetFrames)
        let bpm = round(best.bpm, 2)
        guard bpm > 0 else { return nil }
        let centerOffset = Double(frame) / (2 * sampleRate)
        return Analysis(
            version: analysisVersion,
            bpm: bpm,
            beatPeriod: 60 / bpm,
            firstBeat: round(beatFrame / fps + centerOffset, 3),
            offset: round(best.offsetFrames / fps + centerOffset, 3),
            duration: Double(mono.count) / sampleRate,
            confidence: round(best.contrast, 2),
            key: nil
        )
    }

    // MARK: Planner

    static func normalizeBPM(_ bpm: Double) -> Double {
        var value = bpm
        while value > 0 && value < 90 { value *= 2 }
        while value >= 180 { value /= 2 }
        return value
    }

    static func planBlend(a: Analysis?, b: Analysis?, duration: Double, currentTime: Double, bars requestedBars: Int = 4) -> BlendPlan? {
        guard let a, let b else { return nil }
        guard a.bpm > 0, b.bpm > 0, a.beatPeriod > 0, b.beatPeriod > 0 else { return nil }
        let trackDuration = duration > 0 ? duration : a.duration
        let current = currentTime.isFinite ? currentTime : 0
        guard trackDuration > 0 else { return nil }

        let pA = a.beatPeriod
        let barDurA = pA * Double(beatsPerBar)
        var bars = max(1, requestedBars)
        var blendSeconds = Double(bars) * barDurA
        if trackDuration < 60 || blendSeconds > trackDuration * 0.3 {
            bars = max(1, bars / 2)
            blendSeconds = Double(bars) * barDurA
        }
        if trackDuration < 24 || blendSeconds > trackDuration - 10 { return nil }

        let firstBar = a.firstBeat > 0 ? a.firstBeat : 0
        var j = ((trackDuration - blendSeconds - firstBar) / barDurA).rounded()
        if j < 1 { j = 1 }
        var mixStart = firstBar + j * barDurA
        if mixStart + blendSeconds > trackDuration - 0.08 {
            j -= 1
            mixStart = firstBar + j * barDurA
        }
        if j < 1 || mixStart <= 0 { return nil }
        let mixEnd = mixStart + blendSeconds
        if mixEnd > trackDuration - 0.05 { return nil }
        if mixStart - current < 0.15 { return nil }

        let normA = normalizeBPM(a.bpm)
        let normB = normalizeBPM(b.bpm)
        let rawRate = normA / normB
        let rateB = max(0.92, min(1.08, rawRate))

        let gridStart = b.offset > 0 ? b.offset : (b.firstBeat > 0 ? b.firstBeat : 0)
        var inStart = max(0, min(gridStart, 8))
        let needed = blendSeconds * rateB + 1.5
        if b.duration > 0 && inStart + needed > b.duration {
            if needed > b.duration { return nil }
            inStart = 0
        }
        return BlendPlan(
            mixStart: mixStart,
            mixEnd: mixEnd,
            blendSeconds: blendSeconds,
            blendBars: bars,
            blendBeats: bars * beatsPerBar,
            inStart: inStart,
            rateB: rateB,
            tempoA: normA,
            tempoB: normB,
            rateMatched: abs(rawRate - rateB) < 1e-6
        )
    }
}
