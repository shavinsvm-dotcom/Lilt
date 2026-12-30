/* Lilt Automix analysis and blend planning.
 *
 * This is a browser port of the method used by walkywalker/automix
 * (https://github.com/walkywalker/automix):
 *   1. Analysis: spectral-flux onset detection, tempo by autocorrelation of
 *      the detection function, and a fixed beat grid fitted to the onsets.
 *   2. Mix: tracks are beat-matched by tempo and joined on bar lines, with a
 *      low-pass sweep on the outgoing track.
 *
 * The module has no DOM or Node dependencies, so it also runs in Node for
 * checks. It is loaded in the renderer before renderer.js.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.LiltAutomix = api;
})(typeof window !== 'undefined' ? window : typeof globalThis !== 'undefined' ? globalThis : null, function () {
  'use strict';

  const ANALYSIS_VERSION = 2;
  const FRAME = 1024; // analysis window in samples
  const HOP = 256; // hop in samples
  const BINS = 64; // phase bins for the beat-grid fit
  const BEATS_PER_BAR = 4;
  const MIN_BPM = 65;
  const MAX_BPM = 190;

  /* ------------------------------------------------------------------ */
  /* Analysis phase: broadband onset detection function (energy flux)    */
  /* ------------------------------------------------------------------ */

  function onsetEnvelope(mono, sampleRate) {
    const frame = FRAME;
    const hop = HOP;
    const count = Math.floor((mono.length - frame) / hop) + 1;
    const fps = sampleRate / hop;
    if (!(count > 8)) return { odf: new Float32Array(0), fps };

    // Broadband energy per frame, as in automix's broadband detection function.
    const energy = new Float32Array(count);
    for (let f = 0; f < count; f += 1) {
      const off = f * hop;
      let sum = 0;
      for (let i = 0; i < frame; i += 1) {
        const v = mono[off + i];
        sum += v * v;
      }
      energy[f] = sum / frame;
    }
    const flux = new Float32Array(count);
    for (let f = 1; f < count; f += 1) {
      const d = energy[f] - energy[f - 1];
      if (d > 0) flux[f] = d;
    }

    let max = 0;
    for (let i = 0; i < count; i += 1) if (flux[i] > max) max = flux[i];
    if (!(max > 1e-9)) return { odf: new Float32Array(0), fps };

    const norm = new Float32Array(count);
    for (let i = 0; i < count; i += 1) norm[i] = flux[i] / max;

    // Light smoothing, then subtract the local mean and keep only the rise.
    const smooth = new Float32Array(count);
    for (let i = 0; i < count; i += 1) {
      const a = i > 0 ? norm[i - 1] : 0;
      const c = i + 1 < count ? norm[i + 1] : 0;
      smooth[i] = (a + 2 * norm[i] + c) / 4;
    }
    const prefix = new Float64Array(count + 1);
    for (let i = 0; i < count; i += 1) prefix[i + 1] = prefix[i] + smooth[i];
    const winFrames = Math.max(3, Math.round(fps * 0.4));
    const out = new Float32Array(count);
    let maxOut = 0;
    for (let i = 0; i < count; i += 1) {
      const lo = Math.max(0, i - winFrames);
      const hi = Math.min(count, i + winFrames + 1);
      const mean = (prefix[hi] - prefix[lo]) / (hi - lo);
      const v = smooth[i] - mean;
      if (v > 0) {
        out[i] = v;
        if (v > maxOut) maxOut = v;
      }
    }
    if (maxOut > 1e-9) {
      for (let i = 0; i < count; i += 1) out[i] /= maxOut;
    }
    return { odf: out, fps };
  }

  /* ------------------------------------------------------------------ */
  /* Tempo: best beat-grid fit over the whole tempo range                */
  /* ------------------------------------------------------------------ */

  // Fold the onset strengths over one beat period. The phase bin with the
  // most energy is the beat position; the mean strength on the grid tells how
  // well a tempo fits the music.
  function combScore(odf, periodFrames) {
    const n = odf.length;
    const hist = new Float64Array(BINS);
    let total = 0;
    for (let i = 0; i < n; i += 1) {
      const v = odf[i];
      if (v <= 0) continue;
      const ph = ((i % periodFrames) + periodFrames) % periodFrames;
      let bin = Math.floor((ph / periodFrames) * BINS);
      if (bin >= BINS) bin = BINS - 1;
      hist[bin] += v;
      total += v;
    }
    const smooth = new Float64Array(BINS);
    let best = -1;
    let bestBin = 0;
    for (let b = 0; b < BINS; b += 1) {
      smooth[b] = hist[(b + BINS - 1) % BINS] * 0.25 + hist[b] * 0.5 + hist[(b + 1) % BINS] * 0.25;
      if (smooth[b] > best) {
        best = smooth[b];
        bestBin = b;
      }
    }
    if (!(best > 0)) return { score: 0, contrast: 0, offsetFrames: 0 };
    const l = smooth[(bestBin + BINS - 1) % BINS];
    const m = smooth[bestBin];
    const r = smooth[(bestBin + BINS) % BINS];
    const den = l - 2 * m + r;
    const shift = Math.abs(den) > 1e-12 ? Math.max(-0.5, Math.min(0.5, (0.5 * (l - r)) / den)) : 0;
    const phaseFrac = (bestBin + 0.5 + shift) / BINS;
    const beats = Math.max(1, n / periodFrames);
    const meanOnBeat = best / beats;
    const meanAll = total / Math.max(1, n);
    return {
      score: meanOnBeat,
      contrast: meanAll > 0 ? meanOnBeat / meanAll : 0,
      offsetFrames: (((phaseFrac % 1) + 1) % 1) * periodFrames,
    };
  }

  // Scan the whole tempo range and keep the slowest near-best fit, so the grid
  // does not land on empty beats when two octaves fit equally well. Blend
  // planning normalises the octave before it matches tempos.
  function globalTempo(odf, fps) {
    const scores = [];
    let maxScore = 0;
    for (let bpm = MIN_BPM; bpm <= MAX_BPM + 1e-9; bpm += 0.1) {
      const periodFrames = (fps * 60) / bpm;
      if (periodFrames < 4 || periodFrames > odf.length / 4) continue;
      const res = combScore(odf, periodFrames);
      scores.push({ bpm, score: res.score });
      if (res.score > maxScore) maxScore = res.score;
    }
    if (!(maxScore > 0)) return 0;
    for (let i = 0; i < scores.length; i += 1) {
      if (scores[i].score >= maxScore * 0.97) return scores[i].bpm;
    }
    return 0;
  }

  function refineTempo(odf, fps, seedBpm) {
    if (!(seedBpm > 0)) return null;
    let best = null;
    for (let bpm = seedBpm - 0.8; bpm <= seedBpm + 0.8 + 1e-9; bpm += 0.02) {
      if (bpm < MIN_BPM - 8 || bpm > MAX_BPM + 8) continue;
      const periodFrames = (fps * 60) / bpm;
      if (periodFrames < 4 || periodFrames > odf.length / 4) continue;
      const res = combScore(odf, periodFrames);
      if (!best || res.score > best.score) {
        best = {
          bpm,
          periodFrames,
          offsetFrames: res.offsetFrames,
          score: res.score,
          contrast: res.contrast,
        };
      }
    }
    return best;
  }

  // First beat of the fixed grid: the grid beat nearest to the first strong
  // onset of the track (the port keeps automix's "first sound is on-beat" rule).
  function firstBeatFrame(odf, periodFrames, offsetFrames) {
    const n = odf.length;
    let max = 0;
    for (let i = 0; i < n; i += 1) if (odf[i] > max) max = odf[i];
    let first = 0;
    for (let i = 1; i < n; i += 1) {
      if (odf[i] > max * 0.3) {
        first = i;
        break;
      }
    }
    let k = Math.round((first - offsetFrames) / periodFrames);
    if (k < 0) k = 0;
    return Math.max(0, offsetFrames + k * periodFrames);
  }

  function analyzeSamples(mono, sampleRate) {
    if (!mono || !mono.length || !(sampleRate > 0)) return null;
    if (mono.length < FRAME * 8) return null;
    const { odf, fps } = onsetEnvelope(mono, sampleRate);
    if (!odf.length) return null;
    const seed = globalTempo(odf, fps);
    if (!(seed > 0)) return null;
    const best = refineTempo(odf, fps, seed);
    if (!best || !(best.score > 0)) return null;
    const beatFrame = firstBeatFrame(odf, best.periodFrames, best.offsetFrames);
    const bpm = Math.round(best.bpm * 100) / 100;
    if (!(bpm > 0)) return null;
    const centerOffset = FRAME / (2 * sampleRate);
    return {
      version: ANALYSIS_VERSION,
      bpm,
      beatPeriod: 60 / bpm,
      firstBeat: Math.round((beatFrame / fps + centerOffset) * 1000) / 1000,
      offset: Math.round((best.offsetFrames / fps + centerOffset) * 1000) / 1000,
      duration: mono.length / sampleRate,
      confidence: Math.round(best.contrast * 100) / 100,
    };
  }

  /* ------------------------------------------------------------------ */
  /* Mix phase: beat-matched, bar-aligned blend plan                     */
  /* ------------------------------------------------------------------ */

  // Put a tempo in the 90-180 BPM octave so tracks that are counted in half
  // or double time still beat-match.
  function normalizeBpm(bpm) {
    let value = bpm;
    while (value > 0 && value < 90) value *= 2;
    while (value >= 180) value /= 2;
    return value;
  }

  function planBlend(a, b, options) {
    options = options || {};
    if (!a || !b) return null;
    if (!(a.bpm > 0) || !(b.bpm > 0) || !(a.beatPeriod > 0) || !(b.beatPeriod > 0)) return null;
    const duration = Number(options.duration) > 0 ? Number(options.duration) : Number(a.duration);
    const current = Number(options.currentTime) || 0;
    if (!(duration > 0)) return null;

    const pA = a.beatPeriod;
    const barDurA = pA * BEATS_PER_BAR;
    let bars = Math.max(1, Math.round(Number(options.bars) || 4));
    let blendSeconds = bars * barDurA;
    if (duration < 60 || blendSeconds > duration * 0.3) {
      bars = Math.max(1, Math.floor(bars / 2));
      blendSeconds = bars * barDurA;
    }
    if (duration < 24 || blendSeconds > duration - 10) return null;

    const firstBar = Number(a.firstBeat) > 0 ? Number(a.firstBeat) : 0;
    let j = Math.round((duration - blendSeconds - firstBar) / barDurA);
    if (j < 1) j = 1;
    let mixStart = firstBar + j * barDurA;
    if (mixStart + blendSeconds > duration - 0.08) {
      j -= 1;
      mixStart = firstBar + j * barDurA;
    }
    if (j < 1 || !(mixStart > 0)) return null;
    const mixEnd = mixStart + blendSeconds;
    if (mixEnd > duration - 0.05) return null;
    if (mixStart - current < 0.15) return null;

    const normA = normalizeBpm(a.bpm);
    const normB = normalizeBpm(b.bpm);
    const rawRate = normA / normB;
    const rateB = Math.max(0.92, Math.min(1.08, rawRate));

    // Start the incoming track on the first beat of its grid near the top.
    const gridStart = Number(b.offset) > 0 ? Number(b.offset) : Number(b.firstBeat) > 0 ? Number(b.firstBeat) : 0;
    const inStart = Math.max(0, Math.min(gridStart, 8));
    const needed = blendSeconds * rateB + 1.5;
    if (Number(b.duration) > 0 && inStart + needed > Number(b.duration)) {
      if (needed > Number(b.duration)) return null;
      return planWith(b, 0);
    }
    return planWith(b, inStart);

    function planWith(trackB, start) {
      return {
        mixStart,
        mixEnd,
        blendSeconds,
        blendBars: bars,
        blendBeats: bars * BEATS_PER_BAR,
        inStart: start,
        rateB,
        tempoA: normA,
        tempoB: normB,
        rateMatched: Math.abs(rawRate - rateB) < 1e-6,
      };
    }
  }

  return {
    ANALYSIS_VERSION,
    analyzeSamples,
    normalizeBpm,
    planBlend,
  };
});
