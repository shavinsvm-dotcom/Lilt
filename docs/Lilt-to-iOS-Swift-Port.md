# Lilt: Systems Guide and iOS (Swift) Port

This document explains how Lilt's music systems work in the Electron app, and how to
rebuild each one in Swift for iOS with the same behaviour.

It covers:

1. AutoMix (beat analysis, blend planning, two-deck performance, loudness)
2. The blurred-cover background
3. The recommendation system ("For you") and radio continuation
4. Lyrics animations
5. Motion and the bounce
6. Playback errors and the AutoMix fixes
7. The iOS project plan, and what cannot be ported

Source files in this workspace:

| Area | File | Main lines |
|---|---|---|
| AutoMix DSP and planner (pure JS) | `automix.js` | 1–302 |
| AutoMix engine, decks, errors | `renderer.js` | 4569–5525, 4075–4320 |
| Recommendations | `renderer.js` | 1615–1812, 4242–4285 |
| Ambient background (JS) | `renderer.js` | 520–605, 4035–4060 |
| Ambient background (CSS) | `styles.css` | 98–360, 6460–6495, 2020–2110 |
| Motion layer I (springs, page, fullscreen) | `styles.css` | 7735–8388 |
| Motion layer II (press, hover, bounce, replace) | `styles.css` | 8390–8803 |
| Lyrics engine (JS) | `renderer.js` | 3092–3629 |
| Lyrics CSS | `styles.css` | 2771–2935, 8240–8375 |
| Lyrics service (LRCLIB) | `lib/lyricsService.cjs` | 475–860 |
| Catalog (search, radio) | `lib/youtubeCatalog.cjs` | 839–899 |
| Stream resolver / provider | `lib/resolver.cjs`, `lib/youtubeProvider.cjs` | all |
| Stream proxy and caching | `main.js` | 140–330, 440–520 |

---

> ## NOTE TO THE AGENT RECEIVING THIS DOCUMENT — READ FIRST
>
> **All Swift code in this document is incomplete and unchecked.**
>
> - No Swift code here has been compiled or run. This workspace has no Swift
toolchain. Treat every snippet as a blueprint, not as finished code.
> - Snippets leave out helper types, views, error branches, conversions and wiring.
> - Only two parts are written as full step-by-step translations of existing JS:
`Automix` (section 1.6) and `LyricsCore` (section 4.3). Even these must be
compiled and tested.
> - **Before you use any Swift code:** check it against the specification in the same
section (constants, formulas, order of steps, units, timing). Complete the missing
parts. Compile it. Run tests with the same inputs and expected values as the JS.
> - The JS files in this workspace are the reference. If this document and the code
disagree, the code is correct. Re-read the JS and fix the document.
> - Each Swift section ends with a **Swift code status** table. It lists what is
complete, what is missing, and what to check.
> - Do not change the specifications (constants, formulas, timings) to make the Swift
code easier to write. If the Swift engine cannot match a step, say so and explain why.

**Swift completeness map**

| Area | In this document | Missing / must be written |
|---|---|---|
| AutoMix analysis + blend plan | Full translation (`Automix.swift`, 1.6) | Compile; unit tests against `automix.js` results |
| AutoMix two-deck engine | Graph, constants, curves, timing, control loop | Whole `AVAudioEngine` engine, PCM transport, biquad integration, curve scheduler, loudness, swap (only a `Biquad` struct exists) |
| Blurred-cover background | `AmbientModel`, pre-blur, `AmbientBackground` view | Fullscreen variant, ribbon colours from cover, reduced transparency/motion, cache limits |
| Recommendations | Models, `Library`, `Recommender` | `MusicCatalog` backends (server or MusicKit), queue wiring, UI |
| Lyrics | Core math (`LyricsCore`, 4.3) | View layer (scroll view, display link, glides, line taps, fling), LRCLIB client, LRC/YAML parser |
| Motion and bounce | Tokens, `ButtonStyle`, symbol effects, custom bounce | Full modifier set for every element in the CSS tables; reduced-motion gates |
| Error handling | `PlaybackController` outline, `blendFailed` outline | Engine interface (`AudioEngine`), queue/shuffle/sleep/repeat logic, iOS audio session and interruption handling |

---

---

## 0. Short version

| System | Web technology today | iOS equivalent |
|---|---|---|
| AutoMix analysis | Pure JS math on mono 22.05 kHz Float32 samples | Swift file with the same math (`Automix.swift`) |
| AutoMix playback | HTML `<audio>` + Web Audio `AudioContext`, two decks, biquads and gains | `AVAudioEngine` with two decks. Exact method: one `AVAudioSourceNode` mixing two PCM decks with the same biquad and curve math. Simpler method: two `AVAudioPlayerNode`s with `AVAudioUnitEQ` and mixer volumes |
| Ambient background | CSS layers with `filter: blur(48px) saturate(1.3) scale(1.3)` | Cached pre-blurred image with `CIGaussianBlur`, behind SwiftUI views. Glass panels use `.ultraThinMaterial` / `UIVisualEffectView` |
| Recommendations | Local scoring in the renderer, YouTube Music radio/search over IPC | Same scoring in Swift; data comes from your own server or MusicKit |
| Lyrics | LRCLIB fetch in main process, JS frame loop writing `--glide` and `--pop` | Same math in Swift, driven by `CADisplayLink` or `TimelineView` |
| Motion | CSS transitions and keyframes | SwiftUI `.animation(.spring(...))`, `.symbolEffect`, `KeyframeAnimator`, custom `ButtonStyle` |
| Errors | Retry once, auto-skip, blend fallback | Same rules in a Swift `PlaybackController`, plus `AVAudioSession` interruption handling |

Porting order that keeps the work testable:

1. Pure math first: `Automix.swift` (analysis + plan) and its unit tests. This has no
   audio or UI dependencies.
2. Audio engine with local files and a small looping test harness.
3. Lyrics math + a simple lyrics screen.
4. Recommendations with a mock backend.
5. Background, motion and bounce, which are visual polish.

---

## 1. AutoMix

### 1.1 What AutoMix does

AutoMix is on by default (`state.autoMix = true`). It does four things:

1. **Analyses** the current and next track: tempo (BPM), beat phase and the first beat.
2. **Plans** a blend on a bar line near the end of the current track, with a tempo match.
3. **Performs** the blend on two audio decks: the next track enters on a bar line while
   the ending track is low-pass swept, the bass is swapped at 250 Hz, and the outgoing
   high notes fade fast.
4. **Levels loudness**: every track is measured and its gain is set toward a −15 dB target.

Tracks it cannot analyse fall back to a plain end-of-track fade. Loudness levelling
still works.

The method follows the ideas of `walkywalker/automix` (GPL-2.0, ideas only, no code
copied) and `aryancodesit/AUTOMIX` (bass swap and high-note fade).

### 1.2 Constants

From `renderer.js` (4569–4600) and `automix.js` (17–24):

| Name | Value | Meaning |
|---|---|---|
| `FRAME` | 1024 samples | analysis window |
| `HOP` | 256 samples | analysis hop |
| `BINS` | 64 | phase bins for the beat-grid fit |
| `BEATS_PER_BAR` | 4 | 4/4 bars |
| `MIN_BPM` / `MAX_BPM` | 65 / 190 | tempo scan range |
| `MIX_ANALYSIS_VERSION` | 2 | cache version (older caches are ignored) |
| `MIX_ANALYSIS_SR` | 22050 Hz | decode sample rate for analysis |
| `MIX_BLEND_BARS` | 4 | preferred blend length in bars |
| `MIX_ARM_LEAD_S` | 3 s | arm the blend when mixStart is this close |
| `MIX_FILTER_HZ` | 20000 Hz | resting low-pass frequency |
| `MIX_BLEND_LOWPASS_HZ` | 320 Hz | end of the outgoing low-pass sweep |
| `MIX_BASS_SPLIT_HZ` | 250 Hz | bass/high split point |
| `MIX_TARGET_DB` | −15 dB | loudness target |
| `MIX_MIN_GAIN` / `MIX_MAX_GAIN` | 0.55 / 1.4 | loudness gain limits |
| `MIX_FADE_IN_S` | 1.1 s | fade-in at track start |
| `MIX_FADE_OUT_S` | 2.6 s | plain fade-out fallback |
| `MIX_PREFETCH_S` | 20 s | prefetch window before the end |
| `MIX_SETTLE_SAMPLES` | 6 | analyser readings before loudness is fixed |

Persistent state:

- `localStorage['lilt.automix.levels.v1']`: map of `trackId → measured dB` (max 400
  entries, newest kept).
- `localStorage['lilt.automix.analysis.v1']`: map of `trackId|roundedDuration → analysis`
  (max 120 entries).
- The analysis cache key is `analysisKey(track) = "${track.id}|${Math.round(track.duration || 0)}"`.
  A track that changes duration is analysed again.

### 1.3 Phase 1: analysis (`automix.js`)

Input: mono Float32 samples at 22 050 Hz (the renderer decodes the audio with
`OfflineAudioContext(1, 1, 22050)` and `decodeAudioData`, then averages left and right
channels with `mixDownMono`). A track shorter than `FRAME * 8` = 8192 samples
(≈ 0.37 s at 22.05 kHz) is rejected.

**Step 1 – Onset envelope (`onsetEnvelope`).**

- `count = floor((mono.length − 1024) / 256) + 1`; `fps = sampleRate / 256`
  (= 86.1328 at 22 050 Hz). If `count ≤ 8`, stop.
- For each frame `f`: `energy[f]` = mean square of the 1024 samples.
- `flux[f] = max(0, energy[f] − energy[f−1])` for `f ≥ 1` (broadband energy flux).
- Divide by the maximum flux. If the max is ≤ 1e-9, stop.
- Smooth: `smooth[i] = (norm[i−1] + 2·norm[i] + norm[i+1]) / 4` (0 outside the range).
- Subtract the local mean over ±`winFrames`, where
  `winFrames = max(3, round(fps · 0.4))` (≈ 34 frames, ±0.4 s), using a prefix sum.
- Keep only positive values, then divide by the largest positive value.
- The result is the onset detection function `odf`, values 0..1, length `count`.

**Step 2 – Beat-grid fit for one period (`combScore`).**

- For each frame `i` with `odf[i] > 0`, fold it into a 64-bin histogram by phase:
  `ph = i mod periodFrames`; `bin = floor(ph / periodFrames · 64)`.
- `total` = sum of all `odf`.
- Smooth the histogram with a circular 3-tap filter: `(hist[b−1] + 2·hist[b] + hist[b+1]) / 4`.
- The best bin `bestBin` has the maximum smoothed value `best`.
- Sub-bin position by parabolic interpolation:
  `den = l − 2m + r`, `shift = clamp(0.5·(l − r) / den, −0.5, 0.5)` (0 if `|den| ≤ 1e-12`).
- `phaseFrac = (bestBin + 0.5 + shift) / 64`.
- `beats = max(1, n / periodFrames)`.
- `score = best / beats` (mean onset strength on the grid).
- `contrast = meanOnBeat / meanAll` where `meanAll = total / max(1, n)`.
- `offsetFrames = frac(phaseFrac) · periodFrames`.

**Step 3 – Global tempo (`globalTempo`).**

- Scan `bpm` from 65 to 190 in 0.1 steps (1251 values, loop while `bpm ≤ 190 + 1e-9`).
- `periodFrames = fps · 60 / bpm`; skip if `periodFrames < 4` or
  `periodFrames > odf.length / 4`.
- Score each bpm with `combScore`.
- Return the **slowest** bpm whose score is at least 97% of the best score. Choosing the
  slowest near-best fit avoids locking onto a double-time grid.
- Return 0 if no score exists.

**Step 4 – Refine (`refineTempo`).**

- Search `seed − 0.8 … seed + 0.8` in 0.02 steps; skip values below 57 or above 198,
  and skip periods that are too short or too long (same limits as step 3).
- Keep the best `score`, and return `{ bpm, periodFrames, offsetFrames, score, contrast }`.
- Return null if there is no seed.

**Step 5 – First beat (`firstBeatFrame`).**

- Find the maximum of `odf`. Find the first index `i ≥ 1` with `odf[i] > 0.3 · max`
  (the first strong onset; "first sound is on-beat").
- `k = max(0, round((first − offsetFrames) / periodFrames))`.
- `beatFrame = max(0, offsetFrames + k · periodFrames)`.

**Step 6 – Output (`analyzeSamples`).**

`centerOffset = 1024 / (2 · sampleRate)` (the frame-centre correction).

```js
{
  version: 2,
  bpm: round(best.bpm * 100) / 100,
  beatPeriod: 60 / bpm,
  firstBeat: round((beatFrame / fps + centerOffset) * 1000) / 1000,
  offset: round((best.offsetFrames / fps + centerOffset) * 1000) / 1000,
  duration: mono.length / sampleRate,
  confidence: round(best.contrast * 100) / 100,
  key: analysisKey(track),
}
```

All values are seconds except BPM, version, duration and confidence.

**Where analysis runs.** `ensureAnalysis(track)` is called from `automixTick` for the
current track and for the locked next track, once per tick. It:

1. Returns the cached analysis if `version === 2 && bpm > 0`.
2. Joins an in-flight job for the same key (`state.automix.analyzing` Map).
3. Gets the stream URL: `streamUrlFor(track)` → current stream, prepared stream, or
   `prepareNextStream(track)` (which calls `catalog('resolve', { track })`).
4. `fetch(url, { headers: { Range: 'bytes=0-' } })` (keeps the stream proxy on its tested
   ranged path), then checks `response.ok` and `byteLength ≥ 4096`.
5. Decodes with `OfflineAudioContext`, mixes to mono, calls `Engine.analyzeSamples`.
6. Stores `analysis[key]`, saves the cache, and returns it.

Any failure returns `null` silently: the track simply gets the plain fade.

### 1.4 Phase 2: the blend planner (`planBlend`)

`planBlend(a, b, { duration, currentTime, bars })` where `a` is the analysis of the
outgoing track, `b` the incoming track, `duration` the current track's duration in
seconds, `currentTime` the playback position, and `bars` (default 4).

Returns `null` (no beat blend; plain fade will be used) in these cases:

- `a` or `b` is null, or either has no `bpm > 0` / `beatPeriod > 0`.
- `duration` is not > 0 after defaulting to `a.duration`.
- `duration < 24`, or blend length > `duration − 10`, or blend end > `duration − 0.05`.
- `mixStart − currentTime < 0.15` (too late to arm).
- Computed `j < 1` or `mixStart ≤ 0`.
- `needed > b.duration` (the incoming track is too short to cover the blend at the
  matched rate).

Calculation:

1. `pA = a.beatPeriod`, `barDurA = pA · 4`.
2. `bars = max(1, round(options.bars || 4))`, `blendSeconds = bars · barDurA`.
3. If `duration < 60` or `blendSeconds > duration · 0.3`: `bars = max(1, floor(bars / 2))`,
   recompute `blendSeconds`.
4. `firstBar = a.firstBeat > 0 ? a.firstBeat : 0`.
5. `j = round((duration − blendSeconds − firstBar) / barDurA)`; if `j < 1`, `j = 1`.
6. `mixStart = firstBar + j · barDurA`.
7. If `mixStart + blendSeconds > duration − 0.08`: `j −= 1`, recompute `mixStart`.
8. `mixEnd = mixStart + blendSeconds`.
9. **Tempo match.** `normalizeBpm` puts a tempo in the 90–180 octave:
   `while bpm < 90 { bpm *= 2 }`, `while bpm ≥ 180 { bpm /= 2 }`.
   `rawRate = normA / normB`; `rateB = clamp(rawRate, 0.92, 1.08)`.
   Playing the incoming track at `rateB` makes its beat period `pB / rateB = pA` when the
   rates match, so the beats line up.
10. **Incoming start.** `gridStart = b.offset > 0 ? b.offset : (b.firstBeat > 0 ? b.firstBeat : 0)`;
    `inStart = clamp(gridStart, 0, 8)` (start on the first grid beat near the top).
    `needed = blendSeconds · rateB + 1.5`.
    If `b.duration > 0` and `inStart + needed > b.duration`: if `needed > b.duration`
    return null, else `inStart = 0`.
11. Returns:

```js
{
  mixStart, mixEnd, blendSeconds,
  blendBars: bars,
  blendBeats: bars * 4,
  inStart, rateB,
  tempoA: normA, tempoB: normB,
  rateMatched: Math.abs(rawRate - rateB) < 1e-6,
}
```

### 1.5 Phase 3: the two-deck engine (`renderer.js` 4569–5410)

**State** (`state.automix`): `ctx` (AudioContext), `analyser`, `buffer`, `active`
(the active deck record), `spare` (the `<audio>` element for the next track), `blend`,
`analysis` (cache), `analyzing` (Map), `prepared` (Map of resolved streams),
`nextLock`, `fadeOutFor`, `fadedInFor`, `prefetchFor`, `measureTrackId`, `sumSquares`,
`sampleCount`, `settled`, `graphFailed`.

**Audio graph** (`attachDeck`, one per audio element, stored in `deckGraphs` WeakMap):

```
                        ┌─ lowpass  250 Hz, Q 0.707 ─ lowGain  ─┐
source (audio element) ─┤                                        ├─ gain ─ lowpass 20 kHz, Q 0.6 ─ analyser ─ speakers
                        └─ highpass 250 Hz, Q 0.707 ─ highGain ─┘
```

- The two filters at 250 Hz split each deck into a bass band and a high band. Each band
  has its own gain, so a blend can swap the bass and fade the high notes separately.
- The `gain` node is the deck level (loudness + fade). The last `lowpass` is the sweep
  filter (20 kHz at rest, down to 320 Hz during the outgoing blend).
- `analyser.fftSize = 2048`, connected to `ctx.destination`; `am.buffer` is a
  `Float32Array(2048)` for loudness measurement.
- `ensureAudioGraph()` creates the context lazily, sets the active deck to `els.audio`,
  and records `graphFailed` on error. If the graph cannot be created, AutoMix does
  nothing (index.html audio still plays natively) and the plain fade also does nothing.
- `syncDeckVolumes()` copies `state.volume` (0 when muted) to both deck elements'
  `.volume`. AudioContext gain is separate (loudness/fades).
- The active track plays on `els.audio`. The next track is loaded into a spare
  `<audio preload="auto">` created by `spareDeckElement()` and bound with
  `bindAudioElement`.

**Next-track selection (`lockedNextTrack`).** Shuffle chooses a random track each call,
so the next track is locked for the life of the current track:
`{ forId, queueIndex, queueLength, track }`. Rules (`peekNextTrack`):
no next when repeat is `one`; if shuffle and queue > 1, `pickShuffledIndex()`;
else `queue[queueIndex + 1]`; if repeat is `all` at the end, `queue[0]`.

**Loudness levelling.**

- `targetGainFor(trackId)`: if a stored dB exists,
  `gain = 10 ^ ((−15 − db) / 20)`, clamped to 0.55…1.4; default 1.
- `automixFadeIn(track)`: called from `onAudioPlay` when AutoMix is on and the track
  has not been faded in. Ramps the deck gain 0 → target over 1.1 s
  (`applyMixGain(target, MIX_FADE_IN_S)`), after resuming a suspended context.
- `measureAutomixLoudness()`: only when playing, no blend, no fade-out, graph exists,
  `elapsed = ctx.currentTime − fadeInAt ≥ 1.25 s`, and the element volume is ≥ 0.05.
  Reads `analyser.getFloatTimeDomainData(am.buffer)`; computes RMS; scales out the
  current gain and element volume:
  `raw = rms / max(0.1, appliedTarget · volume)`.
  Accumulates `raw²` for 6 readings (`MIX_SETTLE_SAMPLES`). Then
  `avgDb = 10 · log10(mean of raw²)`, stored as `round(db·10)/10` in
  `mixLevels[trackId]` (saved), and the gain is ramped to `targetGainFor(track)`
  over 0.9 s. Marks `settled = true` so it runs once per track.

**Prefetch.** When no beat blend is planned yet and the next track exists and
`remaining` is between `MIX_FADE_OUT_S + 0.4` (3.0 s) and
`MIX_PREFETCH_S + MIX_FADE_OUT_S` (22.6 s), `automixPrefetch(next)` calls
`prepareNextStream(next)` once per track (`am.prefetchFor`). Prepared streams are kept
in `am.prepared` (max 8; each entry is `{ url, stream, promise }`).

**Arming the blend (`tryArmBlend`).** Called each tick. Requires: current track, no
active blend, not resolving, sleep mode not `track`, repeat not `one`, locked next track
exists and differs, `window.LiltAutomix` exists, both analysis entries present, plan
valid, `remaining = plan.mixStart − current` inside `(0.1, 3.0]`, a prepared stream URL
for the next track, a working audio graph, and the active deck being `els.audio`.
It then:

1. Takes the spare element and attaches a deck (`recB`), resetting `recB` to silence:
   gain 0, filter 20 kHz, band gains 1.
2. `recA = am.active`.
3. `leadIn = plan.inStart / rateB`.
   `startPos = remaining > leadIn ? 0 : max(0, plan.inStart − remaining · rate)`.
   (If there is time before the entry point, start the incoming track from the top;
   otherwise pre-roll it so its first beat lands on `mixStart`.)
4. Creates `blend = { next, plan, element, recA, recB, stream, startPos, started: false, timer }`
   and stores it in `am.blend`.
5. Resets the spare element, sets `playbackRate = defaultPlaybackRate = rateB`, and sets
   `element.src = entry.url` (after installing `loadedmetadata` and `error` listeners).
6. On `loadedmetadata`: set `element.currentTime = startPos`;
   `waitSec = max(0, plan.mixStart − els.audio.currentTime − leadIn)`.
   If `startPos > 0` or `waitSec ≤ 0.02`: call `startBlendPlayback(blend)` now.
   Else set a timer for `waitSec · 1000 − 15` ms.
7. If the spare element fires `error`: `blendFailed(blend)`.

**Starting the blend (`startBlendPlayback`).** If the primary audio is paused, set
`blend.pendingStart = true` and wait (the user paused before the blend began). Otherwise:

- `playCtx = ctx.currentTime`; call `element.play()`; if the promise rejects, call
  `blendFailed`.
- `pos = element.currentTime`; `T0 = playCtx + max(0, (plan.inStart − pos) / rateB)`
  (the audio-clock time when the incoming track reaches its first beat).
- `curveStart = max(playCtx + 0.02, T0)`.
- `targetA = clamp(appliedTarget, 0.05, 2)`; `targetB = targetGainFor(next.id)`.
- Builds four gain curves of 96 points, with `x` from 0 to 1, `half = max(0, x − 0.5) · π`:

| Curve | Formula | Meaning |
|---|---|---|
| `curveAHigh` | `cos(x·π/2)^4` | outgoing highs fade fast |
| `curveALow` | `x < 0.5 ? 1 : cos(half)` | outgoing bass holds, then fades |
| `curveBHigh` | `sin(x·π/2)` | incoming highs equal-power |
| `curveBLow` | `x < 0.5 ? 0 : sin(half)` | incoming bass silent, then comes in |

- Schedules on the audio params (all in a try/catch, so automation failure cannot stop
  the deck swap):
  - Outgoing (`recA`): `gainA` at `targetA` at `playCtx`;
    `filterA.frequency` = 20 kHz at `playCtx` and still 20 kHz at
    `curveStart + blendSeconds·0.35`, then `exponentialRampToValueAtTime(320,
    curveStart + blendSeconds·0.98)`;
    `aHigh` 1 → `curveAHigh`; `aLow` 1 → `curveALow`, both from `curveStart` over
    `blendSeconds`.
  - Incoming (`recB`): `gainB` = `targetB` at `playCtx`; `bHigh` 0 → `curveBHigh`;
    `bLow` 0 → `curveBLow`, both from `curveStart` over `blendSeconds`.
- Sets `blend.started = true`, `blend.T0 = T0`.

**Finishing the blend (`finishBlend`).** Called when the primary audio's current time
reaches `mixEnd − 0.06`, or when the primary audio fires `ended` while a started blend
exists.

1. Promotes the spare element: `els.audio = newEl`; swaps it into the old element's DOM
   place and keeps the `id` (so the active audio stays in the page); the old element
   becomes `am.spare`.
2. Pauses and clears the old element.
3. Resets `recA` (gain 0, filter 20 kHz, bands 1) and `recB` (gain = target for next,
   filter 20 kHz, bands 1).
4. `am.active = recB`, `am.gain = recB.gain`, `am.filter = recB.filter`.
5. Sets `state.currentStream = blend.stream`, updates `queueIndex` to the next track's
   place, `state.currentTrack = next`, clears `resolving`/`audioRetried`, resets
   `skipStreak`, calls `resetAutomixForTrack(next)` (which clears `fadeOutFor` and
   fade flags and applies gain) then sets `am.fadedInFor = next.id` and applies the
   target gain; syncs deck volumes.
6. Updates the UI: set player state to `playing`, status empty, toggle label, `addRecent`,
   `recordPlay`, player track UI, art pop (`playPopArt`), playing rows, queue, timeline.

**Cancelling a blend (`abortBlend(restoreGain = true)`).**

- Clears the timer, pauses the spare element and removes its `src`.
- Resets `recB` to gain 0 / filter 20 kHz / bands 1.
- If `recA` is still the active deck: restores bands to 1, filter to 20 kHz, and (when
  `restoreGain`) ramps gain to the current track's target over 0.15 s.
- Called with `restoreGain = false` from `resetAutomixForTrack` (track change),
  `toggleAutoMix` when switched off, etc. Called with default `true` from seeks
  (`seekToRatio`), previous-track restart (`playPrevious`), lyric line clicks, and from
  `automixTick` when an armed blend never started and `current ≥ mixStart + 0.5`.

**Pause and resume during a blend.**

- `togglePlay` when playing → `els.audio.pause()` then `pauseIncomingDeck()`
  (pauses the spare element if it is playing).
- `togglePlay` when paused/ready → `els.audio.play()` then `resumeIncomingDeck()`:
  if the blend was armed but not started and `pendingStart` is set, start it now
  (`startBlendPlayback`); if it had started and the spare is paused, call
  `element.play()` on it.

**Plain fade fallback (`automixTick`).** When AutoMix is on but no beat blend is armed:

- If the user seeks back after the fade started (`fadeOutFor === track.id` and
  `remaining > 3.6`), clear `fadeOutFor` and ramp gain back to target over 0.4 s.
- If `willContinue` (a next track exists, or this is the last queue item and radio may
  add more), sleep mode is not `track`, and `remaining` is between 0.9 s and
  `MIX_FADE_OUT_S + 0.4` (3.0 s) and the fade has not started: set
  `fadeOutFor = track.id` and ramp gain to 0 over `max(0.4, remaining − 0.25)` s.
- This covers tracks that could not be analysed, tracks with no plan, and incoming decks
  that failed.

**Track end (`onAudioEnded`)** when no blend is active:

- If a blend exists: finish it if started; otherwise abort it.
- Sleep timer `track` → end sleep timer.
- Repeat `one` → reset fade, ramp gain back to target (0.4 s), seek to 0, play.
- Shuffle → `playNext()`.
- Next in queue → `playTrack(queue[queueIndex + 1], queue)`.
- Repeat `all` → `playTrack(queue[0], queue)`.
- Else → `loadRadioNext(true)` (see section 3.4).

**Toggle (`toggleAutoMix`, key `A`).**

- Off: `abortBlend(false)`, clear `fadeOutFor`/`fadedInFor`, `applyMixGain(1, 0.2)`,
  toast `AutoMix off`.
- On: `automixFadeIn(currentTrack)` if audio is playing and state is `playing`;
  toast `AutoMix on · beat-matched blends`.

`toggleAutoMix` saves the library (`saveLibrary`) so the on/off choice persists.

### 1.6 Swift port of the pure part (`Automix.swift`)

This file is a direct translation of `automix.js`. It has no audio dependencies.
Input for analysis is `[Float]` mono PCM at 22 050 Hz (use `AVAssetReader` with LPCM
output settings: Float32, 1 channel, 22 050 Hz, or decode at the file's rate and convert
with `AVAudioConverter`).

```swift
import Foundation

enum Automix {
    static let analysisVersion = 2
    static let frame = 1024
    static let hop = 256
    static let bins = 64
    static let beatsPerBar = 4
    static let minBPM = 65.0
    static let maxBPM = 190.0

    struct Analysis: Codable, Equatable {
        var version: Int
        var bpm: Double
        var beatPeriod: Double
        var firstBeat: Double
        var offset: Double
        var duration: Double
        var confidence: Double
        var key: String?
    }

    struct BlendPlan: Equatable {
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
        let p = pow(10.0, Double(digits))
        return (value * p).rounded() / p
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
            for i in 0..<frame { let v = mono[off + i]; sum += v * v }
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
            if v > 0 { out[i] = Float(v); if Float(v) > maxOut { maxOut = Float(v) } }
        }
        if maxOut > 1e-9 { for i in 0..<count { out[i] /= maxOut } }
        return (out, fps)
    }

    // MARK: Comb score

    private struct CombResult { var score: Double; var contrast: Double; var offsetFrames: Double }

    private static func combScore(_ odf: [Float], _ periodFrames: Double) -> CombResult {
        let n = odf.count
        var hist = [Double](repeating: 0, count: bins)
        var total = 0.0
        for i in 0..<n {
            let v = Double(odf[i]); if v <= 0 { continue }
            let ph = (Double(i).truncatingRemainder(dividingBy: periodFrames) + periodFrames)
                .truncatingRemainder(dividingBy: periodFrames)
            var bin = Int((ph / periodFrames * Double(bins)).rounded(.down))
            if bin >= bins { bin = bins - 1 }
            hist[bin] += v
            total += v
        }
        var smooth = [Double](repeating: 0, count: bins)
        var best = -1.0, bestBin = 0
        for b in 0..<bins {
            smooth[b] = hist[(b + bins - 1) % bins] * 0.25 + hist[b] * 0.5 + hist[(b + 1) % bins] * 0.25
            if smooth[b] > best { best = smooth[b]; bestBin = b }
        }
        guard best > 0 else { return CombResult(score: 0, contrast: 0, offsetFrames: 0) }
        let l = smooth[(bestBin + bins - 1) % bins]
        let m = smooth[bestBin]
        let r = smooth[(bestBin + 1) % bins]
        let den = l - 2 * m + r
        let shift = abs(den) > 1e-12 ? max(-0.5, min(0.5, 0.5 * (l - r) / den)) : 0
        let phaseFrac = (Double(bestBin) + 0.5 + shift) / Double(bins)
        let beats = max(1, Double(n) / periodFrames)
        let meanOnBeat = best / beats
        let meanAll = total / Double(max(1, n))
        let wrapped = ((phaseFrac.truncatingRemainder(dividingBy: 1)) + 1)
            .truncatingRemainder(dividingBy: 1)
        return CombResult(score: meanOnBeat,
                          contrast: meanAll > 0 ? meanOnBeat / meanAll : 0,
                          offsetFrames: wrapped * periodFrames)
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

    private struct Refined { var bpm: Double; var periodFrames: Double; var offsetFrames: Double; var score: Double; var contrast: Double }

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
            if best == nil || res.score > best!.score {
                best = Refined(bpm: bpm, periodFrames: periodFrames,
                               offsetFrames: res.offsetFrames, score: res.score, contrast: res.contrast)
            }
        }
        return best
    }

    private static func firstBeatFrame(odf: [Float], periodFrames: Double, offsetFrames: Double) -> Double {
        guard let maxValue = odf.max() else { return 0 }
        var first = 0
        for i in 1..<odf.count where odf[i] > maxValue * 0.3 { first = i; break }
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
        let duration = duration > 0 ? duration : a.duration
        let current = currentTime.isFinite ? currentTime : 0
        guard duration > 0 else { return nil }

        let pA = a.beatPeriod
        let barDurA = pA * Double(beatsPerBar)
        var bars = max(1, requestedBars)
        var blendSeconds = Double(bars) * barDurA
        if duration < 60 || blendSeconds > duration * 0.3 {
            bars = max(1, bars / 2)
            blendSeconds = Double(bars) * barDurA
        }
        if duration < 24 || blendSeconds > duration - 10 { return nil }

        let firstBar = a.firstBeat > 0 ? a.firstBeat : 0
        var j = ((duration - blendSeconds - firstBar) / barDurA).rounded()
        if j < 1 { j = 1 }
        var mixStart = firstBar + j * barDurA
        if mixStart + blendSeconds > duration - 0.08 {
            j -= 1
            mixStart = firstBar + j * barDurA
        }
        if j < 1 || mixStart <= 0 { return nil }
        let mixEnd = mixStart + blendSeconds
        if mixEnd > duration - 0.05 { return nil }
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
```

Tests to keep from the JS work: synthetic click tracks at 87–174 BPM must be detected,
including the half/double-time traps (the 174 BPM test track was once mis-detected as
116 BPM until the tempo choice became the slowest near-best comb fit). Check that the
first beat is the first strong onset snapped to the grid, and that `planBlend` returns
null on short tracks (< 24 s), on an incoming track shorter than the blend, and when
`mixStart` is inside 0.15 s of the playback position.

### 1.7 Swift audio engine for AutoMix

iOS can stream and mix audio in several ways. Two designs are given: the exact one and
the simple one.

#### Exact design: `AVAudioEngine` + one `AVAudioSourceNode` dual-deck mixer

Why: the web version has sample-level control (split filters at 250 Hz, separate band
gains, a sweep filter, gain curves scheduled on the audio clock, and a playback-rate
change on the incoming deck). `AVAudioPlayerNode` + `AVAudioUnitEQ` can approximate this,
but scheduling per-band gain curves on the audio clock is awkward. A custom render block
gives the same graph as the web version.

**Streams on iOS.** `AVAudioPlayerNode` plays local files or buffers, not remote HTTP
streams. Lilt already caches audio on disk (`lib/mediaCache.cjs`; `main.js` auto-caches a
fresh stream in the background). For iOS, the same approach works:

1. `PlaybackController` resolves a stream URL from your backend.
2. Download the file to the app's Caches directory with `URLSession` (supports Range and
   resumable data), or download ahead while the current track plays (the prefetch step).
3. Decode the local file to PCM. Preferred: `AVAudioFile` for reading, or decode ahead
   with `AVAssetReader` into memory (or a ring buffer on disk for long files).
   Keep the PCM at the output sample rate (44.1/48 kHz), stereo, Float32.
4. Feed the PCM into the two deck buffers of the source node.

**Engine graph.**

```
AVAudioEngine
 └─ AVAudioSourceNode (render block)  ──► mainMixerNode ──► outputNode
        ├─ Deck A transport (position, playbackRate, playing)
        │     └─ Audio: biquad lowpass 250 Hz (Q 0.707) → lowGain ─┐
        │           biquad highpass 250 Hz (Q 0.707) → highGain ──┼→ deckGain → biquad lowpass (20 kHz → 320 Hz, Q 0.6) → sum
        └─ Deck B transport (same chain) ───────────────────────────┘
```

- Keep the **transport** separate from the **audio element** in this app: in Swift a deck
  is a struct with a PCM buffer, an index (in samples), a `rate` (varispeed: advancing
  the read index by `rate` per output sample, which matches `element.playbackRate`),
  the filters and the four gain values.
- Each output sample: read sample A (with linear interpolation for non-1.0 rates),
  split through the 250 Hz low/high biquads, multiply by `lowGain`/`highGain` and mix,
  then the sweep biquad, then multiply by `deckGain`; same for B; sum to the output.
- Use the same constants: `MIX_FILTER_HZ = 20000`, `MIX_BLEND_LOWPASS_HZ = 320`,
  `MIX_FILTER_Q = 0.6`, `MIX_BASS_SPLIT_HZ = 250`, `MIX_SPLIT_Q = 0.707`.
- Biquad (RBJ cookbook), for a low-pass or high-pass at `fc` with quality `Q` and sample
  rate `sr`:

```swift
struct Biquad {
    var b0 = 1.0, b1 = 0.0, b2 = 0.0, a1 = 0.0, a2 = 0.0
    var z1 = 0.0, z2 = 0.0        // direct form II transposed, per channel

    mutating func setLowpass(fc: Double, q: Double, sr: Double) {
        let w0 = 2 * Double.pi * min(max(fc, 10), sr * 0.49) / sr
        let alpha = sin(w0) / (2 * max(q, 0.001))
        let cosw = cos(w0)
        let a0 = 1 + alpha
        b0 = (1 - cosw) / 2 / a0
        b1 = (1 - cosw) / a0
        b2 = b0
        a1 = -2 * cosw / a0
        a2 = (1 - alpha) / a0
    }

    mutating func setHighpass(fc: Double, q: Double, sr: Double) {
        let w0 = 2 * Double.pi * min(max(fc, 10), sr * 0.49) / sr
        let alpha = sin(w0) / (2 * max(q, 0.001))
        let cosw = cos(w0)
        let a0 = 1 + alpha
        b0 = (1 + cosw) / 2 / a0
        b1 = -(1 + cosw) / a0
        b2 = b0
        a1 = -2 * cosw / a0
        a2 = (1 - alpha) / a0
    }

    mutating func process(_ x: Double) -> Double {
        let y = b0 * x + z1
        z1 = b1 * x - a1 * y + z2
        z2 = b2 * x - a2 * y
        return y
    }
}
```

- **Blend control values.** Once the blend starts in your control loop, compute, on a
  60 Hz timer (or per render block from the audio sample clock):
  - `x = clamp((now − T0) / blendSeconds, 0, 1)` and the four curves from the table above
    (96-step table, linear interpolation, or compute the formulas directly).
  - Outgoing sweep: `fc = 20000` while `now < curveStart + 0.35·blendSeconds`; after that
    exponential interpolation to 320 Hz at `curveStart + 0.98·blendSeconds`
    (`fc = 20000 · (320/20000)^t`). A simple and exact option is to recompute the biquad
    coefficients every render block (or every 64 samples) from this `fc`; alternatively
    keep fixed filter coefficients at the start and end and crossfade between them.
  - Schedule by sample time, not wall time: `mixEnd` arrives when the active deck's
    content time reaches `plan.mixEnd`. The active deck's content time = its start
    offset + (samples played since start) / sampleRate · rate. In the web version the
    element's `currentTime` is the content clock (`mixStart`, `mixEnd`, `inStart` are all
    in content seconds).
  - `T0` is the sound-clock time when deck B's content position reaches `plan.inStart`
    at rate `rateB`: `T0 = startClock + max(0, (inStart − posB) / rateB)`.
- **Pause and resume.** Stop advancing the mixer (keep positions). On resume, call
  `AVAudioEngine.start()` / `player.play()` as needed, and if a blend was armed but not
  started, start B now. This reproduces `pauseIncomingDeck` / `resumeIncomingDeck`.
- **Loudness.** Run the same analyser step on the mixed output (or on the deck's own
  output before mixing, as the web version does via `analyser` connected after the deck
  gain/filter). In Swift, compute RMS of the deck output for 6 windows of 2048 samples
  starting 1.25 s after the deck fade-in, with the same formula:
  `raw = rms / max(0.1, appliedTarget · userVolume)`, `avgDb = 10·log10(mean(raw²))`,
  `targetGain = clamp(pow(10, (−15 − avgDb)/20), 0.55, 1.4)`, ramp over 0.9 s.
  Store levels keyed by track id (UserDefaults or a JSON file, max 400 entries).
- **Fade-in** at track start: ramp deck gain 0 → target over 1.1 s.
- **Plain fade fallback**: when remaining ∈ (0.9, 3.0] s and AutoMix is on but no beat
  blend exists, ramp the deck gain to 0 over `max(0.4, remaining − 0.25)` s. If the user
  seeks back to remaining > 3.6 s before the track ends, cancel the fade and ramp back to
  target over 0.4 s.
- **Track swap at blend end**: stop deck A, move deck B's transport to deck A's slot
  (new current track), reset A as the spare, reset B's filters/bands, set B's gain to
  its target, update queue index, current track, recent plays, now-playing info, queue
  UI and timeline — the same steps as `finishBlend` in 1.5.
- **Arming**: a timer/`CADisplayLink` calls the equivalent of `automixTick` while
  playing: it triggers analysis for current and next, prefetches the stream when
  remaining is in (3.0, 22.6] s, and arms the blend when `mixStart − current ∈ (0.1, 3.0]`.
  `ARM_LEAD_S` uses the same values.
- **Audio session** (iOS):

```swift
let session = AVAudioSession.sharedInstance()
try session.setCategory(.playback, mode: .default, options: [])
try session.setActive(true)
```

  Add `UIBackgroundModes = ["audio"]` in Info.plist. Publish
  `MPNowPlayingInfoCenter` (title, artist, artwork, duration, elapsed, rate) and handle
  `MPRemoteCommandCenter` play/pause/next/previous/changePlaybackPosition so the lock
  screen and Control Center work. Use `AVAudioSession.interruptionNotification` to pause,
  and optionally resume after the interruption ends; see section 6 for how this maps to
  the web app's pause/resume rules.

#### Simple design (less exact): `AVAudioPlayerNode` + effects

If you accept small differences in the filter behaviour, you can use:

- Deck A: `AVAudioPlayerNode` → `AVAudioUnitVarispeed` (rate = rateB for the incoming deck)
  → `AVAudioUnitEQ` (one low-pass band at 20 kHz, plus for bass swap a low-shelf band)
  → mixer input with volume.
- Deck B: the same.
- Use `AVAudioUnitEQ`'s `bands` for the sweep and bass, and set `player.volume` or an
  `AVAudioMixerNode` input volume for the fades. Schedule the curve by a `CADisplayLink`
  or `Timer` on the main run loop that sets volumes and filter frequencies from the same
  formulas above.
- Limitation: `AVAudioUnitEQ` has one band per purpose and its parameters are not
  designed for sample-accurate curves; the split at 250 Hz into separate band gains has
  no direct single-unit equivalent, so approximate with low-shelf/cut filters. This is
  why the exact design above is preferred if the blend sound matters.

#### Streaming note

The web engine plays two remote `<audio>` elements at once through Web Audio. On iOS,
`AVAudioPlayerNode` does not read HTTP URLs. Therefore:

- Use a local cache file per track (download on play, prefetch next while the current
  plays), decode PCM, and play from memory or a ring buffer; or
- Use `AVPlayer` for plain playback without beat mixing, and implement a simple
  crossfade with two `AVPlayer`s and `AVMutableAudioMix` volume ramps (this gives the
  plain-fade fallback, not the beat-matched blend).

The rest of this document assumes the local-cache + `AVAudioEngine` route, which is the
closest match to Lilt.

#### Engine specification checklist (what a 1:1 Swift engine must do)

Use this list to write and check the engine. Every item comes from `renderer.js`
4569–5410. Numbers in brackets are JS constant names.

1. **Two decks.** Each deck owns: decoded PCM for one track, a content position in
   seconds, a playback rate, a playing flag, and the four filters + four gains below.
   There is one active deck and one spare deck. Audio events only count for the active
   deck. The spare deck is silent until a blend starts.
2. **Deck signal chain (per deck, per sample).**
   `input → lowpass(250 Hz, Q 0.707)` × `lowGain` plus
   `input → highpass(250 Hz, Q 0.707)` × `highGain` → sum → `deckGain` →
   `lowpass(sweepHz, Q 0.6)` → mix output. The analyser (loudness) reads the deck
   output after the deck gain and filter, before the two decks are summed.
3. **Resting values.** Split filters 250 Hz, Q 0.707; band gains 1; sweep filter
   20 kHz (`MIX_FILTER_HZ`), Q 0.6; deck gain = `targetGainFor(track)` once faded in,
   or 0 during fade-in.
4. **Track start fade-in.** If AutoMix is on and this track was not already faded in:
   set deck gain 0, then ramp linearly to `targetGainFor(track)` over 1.1 s
   (`MIX_FADE_IN_S`) on the audio sample clock. If AutoMix is off, gain is 1 at once.
5. **Loudness (once per track).** Run only when: AutoMix on, no blend, no fade-out
   started, track playing, `trackId == measureTrackId` and not yet settled, and
   `elapsed = audioClockNow − fadeInClockTime ≥ 1.25 s` (`1.1 + 0.15`), and the user
   volume (0 when muted) ≥ 0.05. Each reading: take a 2048-sample window of the deck
   output, compute RMS, set
   `raw = rms / max(0.1, appliedTarget × userVolume)`. Accumulate `raw²` for 6 readings
   (`MIX_SETTLE_SAMPLES`). Then
   `avgDb = 10·log10(mean of raw²)`, store `round(avgDb·10)/10` in the level map
   (key `trackId`, max 400 entries, sorted by dB, highest first, trimmed), and ramp
   deck gain to `targetGainFor(track)` over 0.9 s. Mark settled.
   `targetGainFor`: `10^((−15 − db)/20)`, clamped to `0.55…1.4` (`MIX_TARGET_DB`,
   `MIX_MIN_GAIN`, `MIX_MAX_GAIN`); default 1 when no level is stored.
6. **Next-track lock.** For the life of the current track, choose the next track once
   and keep it for analysis, prefetch and the blend (shuffle must not re-roll):
   no next when repeat is `one`; if shuffle and queue count > 1, a random track that is
   not the current one (try up to 20 times; fall back to index 0); else the next queue
   item; if at the end with repeat `all`, queue item 0. The lock key is
   `(currentTrackId, queueIndex, queueLength)`.
7. **Analysis + prefetch (control tick, while playing).** For current and locked next:
   start analysis if not cached (async, off the audio thread; cache by
   `trackId|round(track.duration)`; version 2; max 120 entries). Prefetch the next
   stream when remaining is in `(3.0, 22.6]` s
   (`remaining > MIX_FADE_OUT_S + 0.4 && remaining ≤ MIX_PREFETCH_S + MIX_FADE_OUT_S`),
   once per track, keeping up to 8 prepared streams.
8. **Arm the blend (control tick).** Conditions: current track exists; no active blend;
   not resolving; sleep mode is not `track`; repeat is not `one`; locked next exists and
   differs; both analyses cached; `planBlend` returns a plan;
   `remainingToMixStart = plan.mixStart − currentTime` is in `(0.1, 3.0]`
   (`MIX_ARM_LEAD_S`); a prepared stream URL exists; the active deck is the primary
   audio deck. Then build the blend:
   - `leadIn = plan.inStart / plan.rateB`;
   - `startPos = remainingToMixStart > leadIn ? 0 : max(0, plan.inStart − remainingToMixStart × rateB)`;
   - spare deck: rate = `plan.rateB`, reset gains/filters (gain 0, sweep 20 kHz, band
     gains 1), load the prepared stream URL, seek to `startPos` when metadata is ready;
   - `waitSec = max(0, plan.mixStart − activeContentTime − leadIn)`; if `startPos > 0` or
     `waitSec ≤ 0.02`, start the blend now; else start it `waitSec − 0.015` s later;
   - if the spare deck fails to load (error) → `blendFailed`.
9. **Start the blend.** If the active deck is paused, mark `pendingStart` and wait.
   Otherwise, at start clock time `playCtx`: `posB` = spare deck content position;
   `T0 = playCtx + max(0, (plan.inStart − posB) / plan.rateB)` (when B reaches its first
   beat); `curveStart = max(playCtx + 0.02, T0)`. Gains: `targetA = clamp(appliedTarget,
   0.05, 2)`, `targetB = targetGainFor(next)`. Curves over 96 points, `x` 0→1,
   `half = max(0, x − 0.5)·π`: A high `cos(x·π/2)^4`; A low `x < 0.5 ? 1 : cos(half)`;
   B high `sin(x·π/2)`; B low `x < 0.5 ? 0 : sin(half)`. Sweep filter on A: 20 kHz at
   `playCtx` and at `curveStart + 0.35·blendSeconds`, then exponential to 320 Hz
   (`MIX_BLEND_LOWPASS_HZ`) at `curveStart + 0.98·blendSeconds`. A deck gain stays at
   `targetA`; B deck gain at `targetB` from `playCtx`. All curve values apply from
   `curveStart` over `blendSeconds`. All four curves must be evaluated on the audio
   clock (sample accurate or per small block), not by wall-clock timers alone.
10. **Finish the blend.** When the active deck's content time ≥ `plan.mixEnd − 0.06`,
    or the active deck ends while a started blend exists: stop the old deck; promote the
    spare deck to active (keep its audio position); reset old deck filters/bands and
    gain 0; reset new active deck: sweep 20 kHz, band gains 1, deck gain
    `targetGainFor(next)` at once; set queue index to next; set current track = next;
    clear resolving / retry flag / skip streak; clear fade flags; mark faded in; sync
    user volume; state = playing; status empty; record play + recent; update UI, queue,
    timeline.
11. **Abort the blend.** On seek, previous-track restart, lyric-line seek, track
    change, AutoMix switched off, or an armed blend that never started when current time
    is ≥ `mixStart + 0.5`: cancel the pending start; stop the spare deck; reset it (gain
    0, 20 kHz, band gains 1); restore the active deck (bands 1, 20 kHz, gain ramps to
    target over 0.15 s if `restoreGain` is true; track change and AutoMix-off use
    `restoreGain = false`, with AutoMix-off then ramping to 1 over 0.2 s).
12. **Pause / resume.** Pause pauses both decks (active content stops; if the spare deck
    is playing, pause it too). Resume resumes the active deck and the spare deck; if the
    blend was armed but not started and `pendingStart` is set, start it at the current
    time.
13. **Plain fade fallback.** When AutoMix is on, no blend is active, a next track may
    follow (next exists, or last queue item and radio may add more), sleep mode is not
    `track`, and remaining is in `(0.9, 3.0]` s: set `fadeOutFor = currentTrackId` and
    ramp the active deck gain to 0 over `max(0.4, remaining − 0.25)` s. If the user seeks
    back so remaining > 3.6 s and the fade is active: clear `fadeOutFor` and ramp gain
    back to target over 0.4 s.
14. **Playback rate.** Rate `rateB` changes both speed and pitch (like
    `element.playbackRate`), range 0.92–1.08, clamped in `planBlend`. The outgoing deck
    always stays at rate 1.
15. **Failure path.** Spare deck error / start failure / missing graph → `blendFailed`:
    abort blend, then plain fade the active deck if more than 0.9 s remains. No analysis
    or no valid plan → plain fade only.
16. **Tests to write (compare with the JS results).**
    - `planBlend` outputs equal to JS for the same analysis inputs and options.
    - Gain curve tables equal to the JS formulas within 1e-6.
    - Biquad frequency response: low-pass −3 dB near 250 Hz, high-pass mirror,
      sweep filter correct at 20 kHz and 320 Hz.
    - A synthetic two-track render: track A ends through the blend into B; the swap
      happens at `mixEnd`; no gap or click; B's content time at swap equals
      `inStart + rateB × time since B start`.
    - Pause at 50% of a blend, resume, and seek-back cancels and re-arms.
    - Loudness: gain for a known RMS test signal matches the formula and the clamp.

#### Swift code status (AutoMix)

| Swift item | Status | Missing / to check |
|---|---|---|
| `Automix.swift` (1.6) | Full translation of `automix.js`; **not compiled** | Compile; run the same unit checks as the JS (synthetic click tracks 87–174 BPM, half/double-time traps, first beat, all `planBlend` null cases, rounding to 2/3 decimals); compare with `node` output on the same `Float32` input |
| `Biquad` struct (1.7) | RBJ cookbook formulas written out; **not compiled or tested** | Check coefficient signs for high-pass, stability at 20 kHz near Nyquist (clamp `fc` to `sr·0.49` is applied), process two channels separately, and verify against Web Audio's `BiquadFilterNode` response. Web Audio uses the same cookbook biquads, but confirm, do not assume |
| Audio engine (1.7) | **Description only — no code** | Write in full with the checklist above: source node, PCM buffers/transports, biquad integration, curve scheduler on sample time, loudness, fade-in/out, blend arm/start/finish/abort, pause/resume, deck swap. Use the checklist as the acceptance test list |
| Playback rate / streaming | Described | PCM transport must interpolate for rates ≠ 1.0; add a PCM decode step (AVAssetReader or AVAudioFile + AVAudioConverter) at 22.05 kHz mono for analysis and at output sample rate for playback |
| Loudness store and analysis cache | Described | Write persistence (JSON file or UserDefaults), keys and limits (400 levels, 120 analyses) |

---

## 2. Background system with the blurred cover

### 2.1 What you see and how it is built

The app's base surface is black (`background: #000`, `styles.css` 82). Above it sits a
`.ambient` layer (`index.html` 58–67, CSS 98–284):

```html
<div class="ambient" id="ambient" aria-hidden="true">
  <div class="ambient-cover" id="ambient-cover"></div>
  <div class="ambient-glow"></div>
  <div class="ambient-orb orb-a"></div>
  <div class="ambient-orb orb-b"></div>
  <div class="ambient-orb orb-c"></div>
  <div class="ambient-refract refract-a"></div>
  <div class="ambient-refract refract-b"></div>
  <div class="ambient-refract refract-c"></div>
  <div class="ambient-vignette"></div>
</div>
```

Today only the **cover** part is active:

- `.ambient` starts at `opacity: 0`.
- When a track with artwork plays, `applyAmbient(artwork)` (`renderer.js` 582–604) loads
  the image with `new Image()` and, on load, sets
  `ambientCover.style.backgroundImage = url(artwork)` and adds class `has-cover` to
  `.app`. On error or with no artwork it removes `has-cover`.
- `.app.has-cover .ambient { opacity: 1 }` and `.app.has-cover .ambient-cover { opacity: 1 }`.
- `.app.has-cover .ambient-glow, .ambient-orb, .ambient-refract { display: none }`.
  The old coloured orbs/ribbons are only used by `.app.has-ambient`, a class the JS no
  longer adds. They remain in the stylesheet as legacy. Orbs also stay still because the
  motion cleanup block sets `animation: none !important` on everything.
- `--ambient-a/b/c` are registered colours (`@property`, defaults are transparent
  colours). The JS does not set them anymore. They only tint the fullscreen "refract"
  ribbons slightly through `color-mix`; most of the ribbon colour comes from the
  hard-coded stops in the gradients.

**Cover layer CSS** (`styles.css` 6462–6476):

```css
.ambient-cover {
  position: absolute; inset: 0;
  background-position: center; background-size: cover;
  filter: blur(48px) saturate(1.3);
  transform: scale(1.3) translateZ(0);
  opacity: 0;
  transition: opacity 0.7s ease;
  pointer-events: none;
}
.app.has-cover .ambient-cover { opacity: 1; }
```

**Shade** (`.app.has-cover .ambient-vignette`, 6488–6494):

```css
background:
  linear-gradient(rgba(0, 0, 0, 0.4), rgba(0, 0, 0, 0.4)),
  radial-gradient(120% 90% at 50% 45%, transparent 50%, rgba(0, 0, 0, 0.5) 100%);
```

**Timing.** `.ambient` itself has `transition: opacity 1s ease` (plus legacy
`--ambient-a/b/c 1.4s ease`); `.ambient-cover` fades its opacity over 0.7 s.

**The player artwork and glow.** `applyNowPlayingArtwork(track)` (`renderer.js`
4035–4055) sets the player art image, sets `#player-glow`'s background image to the
artwork, and calls `applyAmbient(artwork)`. The dock glow itself is hidden in the final
player design (`styles.css` 5505: `.player-glow { display: none }`).

**The fullscreen player background** (`styles.css` 2045–2110; `renderer.js` 3821–3829):

- `#fullscreen-bg` gets the same artwork as `background-image` with
  `filter: blur(48px) saturate(1.3); transform: scale(1.3)`; above it a
  `.fullscreen-shade` of `rgba(0, 0, 0, 0.4)`.
- On top: `.fullscreen-refract` with two `.fs-refract` spans:
  - `fs-refract-a`: conic gradient (stops built from `color-mix` of `--ambient-a/b`
    plus `#8cd7ff`, `#ffa0d7`, and `rgba(255,225,160,0.36)`), `filter: blur(40px)`,
    `opacity: 0.34`, `rotate: -6deg`.
  - `fs-refract-b`: linear gradient (`rgba(255,255,255,0.22)`, `--ambient-c` mix with
    `#bee1ff`), `filter: blur(22px)`, `opacity: 0.28`.
  Both spans are `inset: -28%` inside an `overflow: hidden` layer.

**Glass panels over the background.** These use `backdrop-filter`, so they frost the
already-blurred cover behind them:

- `.player`, `.search-field`, `.glass-btn`, `.queue-panel`, `.playlist-menu`,
  `.shortcuts-panel`, `.toast`: `blur(22px) saturate(180%)` (`--apple-saturate: 180%`,
  `styles.css` 5833, 5925–5940, 6076–6088).
- Plain frost (`.glass`, active nav button): `blur(18px)` (535–540, 605–609).
- Title-bar buttons: `blur(14px)` (481–482).
- `.player .player-fav` (the dock heart tile): nested `blur(16px)` (layer III, 8963–8968).

### 2.2 Performance lessons from this app

The history matters for the port:

- Moving/blurred ambient layers caused lag earlier. Orbs were changed to static gradient
  textures with transform-only movement, then the motion cleanup stopped all looping
  ambient animation altogether. Orbs stay still by preference.
- A lag fix earlier removed blur filters from carousel edge fades and play badges, and
  paused moving lights during scroll, fullscreen and window blur.
- Performance depends heavily on GPU compositing. On the test PC (Intel UHD Graphics 630,
  Electron 45), a full-screen blurred cover plus multiple `backdrop-filter` glass panels
  is expensive: the compositor re-blurs the backdrop whenever content under a glass
  panel changes. The progress bar animating `width` every 250 ms inside the blurred dock
  is one such trigger.
- Rule for iOS: **pre-blur once and cache**. Do not run a live 48 px blur of a
  full-screen image under frequently changing content. A blurred, downscaled copy of the
  cover (for example 64–128 px, blurred with `CIGaussianBlur`, then scaled up to fill the
  screen) looks nearly identical after the 1.3× scale and shade, and costs almost
  nothing per frame.

### 2.3 Swift port

**Ambient background view** (SwiftUI, iOS 16+). The artwork view model mirrors
`applyAmbient`: no artwork → `hasCover = false`; when a new artwork URL arrives, load and
decode the image first, then crossfade in over 0.7 s.

```swift
import SwiftUI
import CoreImage
import UIKit

@MainActor
final class AmbientModel: ObservableObject {
    @Published var cover: UIImage?      // pre-blurred, pre-scaled cover
    @Published var coverKey: String = ""
    private var loadTask: Task<Void, Never>?
    private var cache = NSCache<NSString, UIImage>()
    private let ciContext = CIContext()

    func setArtwork(url: URL?) {
        loadTask?.cancel()
        guard let url else {
            withAnimation(.easeInOut(duration: 0.7)) { cover = nil; coverKey = "" }
            return
        }
        let key = url.absoluteString
        if let cached = cache.object(forKey: key as NSString) {
            withAnimation(.easeInOut(duration: 0.7)) { cover = cached; coverKey = key }
            return
        }
        loadTask = Task { [weak self] in
            guard let self else { return }
            guard let (data, _) = try? await URLSession.shared.data(from: url),
                  let image = UIImage(data: data),
                  !Task.isCancelled else { return }
            let processed = Self.blurredCover(image, ciContext: self.ciContext)
            if let processed { self.cache.setObject(processed, forKey: key as NSString) }
            guard !Task.isCancelled else { return }
            withAnimation(.easeInOut(duration: 0.7)) {
                self.cover = processed
                self.coverKey = key
            }
        }
    }

    /// Blurs a small copy (cheap), then the view scales it up.
    /// CSS: filter: blur(48px) saturate(1.3); transform: scale(1.3).
    nonisolated static func blurredCover(_ image: UIImage, ciContext: CIContext) -> UIImage? {
        // Downscale to 64 px on the long side (about a 4–8 px equivalent blur at full size).
        let target: CGFloat = 64
        let size = image.size
        let scale = min(1, target / max(size.width, size.height))
        let small = CGSize(width: max(1, size.width * scale), height: max(1, size.height * scale))
        let format = UIGraphicsImageRendererFormat.default()
        format.scale = 1
        let tiny = UIGraphicsImageRenderer(size: small, format: format).image { _ in
            image.draw(in: CGRect(origin: .zero, size: small))
        }
        guard let ci = CIImage(image: tiny) else { return nil }
        let clamped = ci.clampedToExtent()
        // Blur sigma in the small image: blurRadiusAtFullSize * downscale
        let sigma = 48.0 * Double(scale)
        let blurred = clamped.applyingGaussianBlur(sigma: sigma)
        let saturated = blurred.applyingFilter("CIColorControls", parameters: [
            kCIInputSaturationKey: 1.3
        ])
        guard let cg = ciContext.createCGImage(saturated, from: ci.extent) else { return nil }
        return UIImage(cgImage: cg)
    }
}

struct AmbientBackground: View {
    @EnvironmentObject var ambient: AmbientModel

    var body: some View {
        ZStack {
            Color.black
            if let cover = ambient.cover {
                Image(uiImage: cover)
                    .resizable()
                    .interpolation(.medium)
                    .scaledToFill()
                    .scaleEffect(1.3)                 // hide blurred edges, as CSS scale(1.3)
                    .id(ambient.coverKey)             // crossfade when the cover changes
                    .transition(.opacity)
            }
            // Shade: 40% black + radial vignette (50% black at the corners).
            Color.black.opacity(0.4)
            RadialGradient(
                colors: [.clear, .black.opacity(0.5)],
                center: UnitPoint(x: 0.5, y: 0.45),
                startRadius: 0,
                endRadius: 620
            )
            .allowsHitTesting(false)
        }
        .ignoresSafeArea()
    }
}
```

Notes:

- If you prefer the exact live blur (only when the content above is static), use
  `Image(uiImage:).resizable().scaledToFill().scaleEffect(1.3).blur(radius: 48, opaque: true).saturation(1.3)`
  — SwiftUI's `.blur` radius maps to a Gaussian sigma similar to CSS `blur()`. Keep the
  cached pre-blur for the real app.
- `.ignoresSafeArea()` on the root, and put the blurred cover behind your content with
  `.background(AmbientBackground())` or a `ZStack`.
- Glass panels: use `.background(.ultraThinMaterial)` (SwiftUI) or `UIVisualEffectView`
  with `UIBlurEffect(style: .systemUltraThinMaterialDark)` for the dock, search field,
  buttons, panels and toast. For the dock, `.background(.regularMaterial, in: RoundedRectangle(cornerRadius: 26, style: .continuous))`
  matches the dark 74%-alpha dock with a blur. Do not nest many materials over each other
  (the web app's nested blur on the dock heart is an unnecessary cost; skip it).
- Fullscreen background: reuse `AmbientBackground` inside the fullscreen cover, adding
  the two ribbon gradients if wanted:

```swift
// Rough SwiftUI equivalent of the fullscreen refract ribbons.
AngularGradient(
    gradient: Gradient(colors: [
        .clear, Color(hex: 0x8CD7FF).opacity(0.72), .clear,
        Color(hex: 0xFFA0D7).opacity(0.70), .clear,
        Color(red: 1, green: 0.88, blue: 0.63).opacity(0.36), .clear
    ]),
    center: .init(x: 0.30, y: 0.40)
)
.rotationEffect(.degrees(-6))
.blur(radius: 40)
.opacity(0.34)
.scaleEffect(1.3)       // covers the blurred edges (CSS inset -28%)
```

  (The web version changes the gradient with the cover colours `--ambient-a/b/c`; on
  iOS, extract 2–3 dominant colours from the cover with `CIImage` + `AVAssetImageGenerator`
  / `CIAreaAverage` or `UIImageColors`-style sampling and feed them in. If you skip this,
  the look matches today's app, where those variables stay at their transparent defaults.)
- Crossfade when the track changes: the image loads off-screen (`URLSession` + decode),
  then the `@Published` cover changes inside `.animation(.easeInOut(duration: 0.7))`. The
  JS code also keeps the old cover until the new image is ready; the `setArtwork` code
  above does the same.
- Respect accessibility settings: if `UIAccessibility.isReduceTransparencyEnabled`, replace
  materials with solid dark colours; with Reduce Motion, remove the 0.7 s/1 s fades
  (use `.animation(nil)` or set the `animation` duration to 0).

#### Swift code status (background)

| Swift item | Status | Missing / to check |
|---|---|---|
| `AmbientModel` | Outline; **not compiled** | Check `Task` cancellation and main-actor use; add a memory limit to the cache; handle image decode failure (keep old cover); clear the cover when a track has no artwork |
| `blurredCover` | Outline; **not compiled** | The 48 px blur is done on a 64 px copy (`sigma = 48 × downscale`). Compare with the live CSS blur (48 px, saturate 1.3) and tune the small-image size/σ. Check the crop to `ci.extent` and `scaleEffect(1.3)` |
| `AmbientBackground` | Outline; **not compiled** | Compare: `.scaledToFill` + `scaleEffect(1.3)` must cover the screen with no edges; shade order (0.4 black, then radial vignette: transparent to 50%, black 50% at the corners, centre at 50%/45%); crossfade 0.7 s; `.ambient` fade 1 s if you layer it separately |
| Fullscreen variant | Description only | Add `.fullscreen-bg` layer + ribbons (`AngularGradient`/`LinearGradient`, blur 40/22, opacity 0.34/0.28, rotation −6°) and the 0.4 black shade. The cover-colour extraction for `--ambient-a/b/c` is not written |
| Glass panels | Description only | Apply `.ultraThinMaterial`/`.regularMaterial` or `UIVisualEffectView`; do not nest blur over blur on the dock heart; add a solid fallback when Reduce Transparency is on |
| Accessibility | Missing | Implement Reduce Transparency and Reduce Motion branches; test in both settings |

---

## 3. Music recommendation system

### 3.1 Stored data

Everything lives in `localStorage['lilt.music.v1']` (`STORAGE_KEY`, `renderer.js` 6), with
a migrated legacy key `pane.music.v1`:

```js
{
  saved: Track[],          // "library" songs
  recent: Track[],         // last 12 played tracks (most recent first)
  plays: { [trackId]: { count: 1..999, last: epochMs, track: Track } },  // max 200
  searches: string[],      // last 6 recent searches
  playlists: [{ id, name, createdAt, tracks: Track[] }],
  autoMix: boolean,
}
```

`Track` (normalized) has at least `id`, `title`, `artist`; plus optional `artwork`,
`album`, `duration`. `recordPlay(track)` increments `plays[id].count` (cap 999), sets
`last = Date.now()`, trims to the 200 most recent entries, and saves.
`addRecent(track)` moves the track to the front of `recent` (max 12).
Both are called from `playTrack`, `finishBlend` and `addRecent` from `recordPlay`
(see 1.5).

### 3.2 Seeds (`buildSeeds`, `renderer.js` 1615–1650)

The "For you" page starts from up to three **seed tracks**, one per artist:

- Weights: each **saved** track: **+5**; each track in each **playlist**: **+3**;
  each track in `plays`: **+min(5, playCount)**; each **recent** track: **+1**.
- Tracks with the same id merge their weights.
- Sort by weight (descending), then by `plays[id].last` (descending) for ties.
- Walk the sorted list; skip a track whose artist (lower-cased, trimmed) was already
  chosen, unless the artist is empty or `unknown artist`. Take at most **3** seeds.

If there are no seeds, the For you page shows the empty state; no network call is made.

### 3.3 Loading picks (`loadForYou`, `renderer.js` 1652–1742)

1. `key = seeds.map(t => t.id).join('|')`. If a request for the same key is already
   `loading`, or the current result is `ready` with the same key and `force` is false,
   reuse it. `force` (the refresh button) bypasses this.
2. Set `state.recommend = { status: 'loading', sections: [], key, seedCount, error: '' }`
   and render the loading state (skeleton rows and "Finding picks…").
3. Build the `known` id set from saved, recent, all playlist tracks, all play keys and
   the seeds themselves.
4. For each seed in parallel:
   - `catalog('radio', { trackId: seed.id, limit: 20 })` → normalize tracks.
   - If that throws or returns nothing, try `catalog('search', { query: seed.artist || seed.title })`.
   - Any failure becomes an empty list for that seed.
5. Use a request serial (`state.recommendSerial`) so an older response cannot overwrite a
   newer one after the seeds change or a refresh is pressed.
6. For each seed result, keep up to **12 fresh tracks** that are not in `known` and not
   already used by an earlier seed. A non-empty group becomes a section:
   `More like {artist}` (or `More like “{title}”` when the artist is missing/unknown).
   Tracks are marked as used across sections.
7. If no section has any track:
   - `status: 'error'` with `error: 'Could not load picks right now.'` when every seed's
     request failed (both radio and search);
   - `status: 'ready'` with no sections when requests succeeded but found nothing new
     (the UI shows "No new picks right now. Play more songs or save a few.").
8. Otherwise, build a **"Made for you"** mix: round-robin across the sections, taking
   index `i` (0..11) from each section in turn, skipping duplicates, stopping at **18**
   tracks. Sections become `[ { title: 'Made for you', tracks: mix }, ...seedSections ]`.
9. Render (`renderForYou`): each section is a shelf with a "Play all" button and a
   horizontal card rail; the page meta reads "From your saved songs, playlists and plays".

**Where the data comes from.** `catalog(...)` in the renderer calls
`window.lilt.catalog.request(...)` (preload) → IPC `lilt:catalog-request` → main process
`handleCatalog`:

- `radio` → `catalog.radio(trackId, limit)` in `lib/youtubeCatalog.cjs` (882–892):
  a `next` request to YouTube Music's InnerTube endpoint with
  `playlistId: "RDAMVM" + videoId` (YouTube Music's auto-generated radio mix), parsed from
  `playlistPanelVideoRenderer` entries, excluding the seed itself, deduplicated, capped
  at 50 (limit 25 by default, the UI uses 15 or 20).
- `search` → YouTube Music search parsing; `resolve` → the audio stream (see 6);
  `cover`/`artistPhoto` → the cover finder (Deezer/iTunes); `lyrics` → LRCLIB (see 4).

So the recommendation *logic* is local and simple; the *catalogue source* is YouTube
Music on the desktop app. For iOS this matters: YouTube stream extraction and InnerTube
calls are not a legal or stable basis for an App Store app. Keep the scoring logic as is,
but put the catalogue behind a server you control (move `lib/` code to a Node service
and expose `/radio`, `/search`, `/resolve` endpoints) or use a licensed source such as
Apple Music via MusicKit.

### 3.4 Radio continuation (`loadRadioNext`, `renderer.js` 4242–4288)

When a track ends with no next item in the queue (and repeat is not `all`/`one`), the
player does not stop:

- Guard `state.radioLoading`.
- Call `catalog('radio', { trackId: currentTrack.id, limit: 15 })`.
- Append tracks that are not already in the queue to `state.queue`; re-render the queue.
- If `shouldPlay` and a next item now exists, `playTrack(next, state.queue)`.
- If nothing new was found: `finishRadioWithoutNext()` — if the audio is still playing,
  keep state `playing` and clear the status; otherwise state `ready`, stop the fade
  (`fadeOutFor = null`), restore gain to 1 if the audio graph exists, seek to 0 if the
  duration is finite, and update the timeline. Then toast `Queue is empty.`
- On a request error: same `finishRadioWithoutNext()` and a toast with the clean error
  message.
- `finally`: clear `radioLoading`.

This is what makes AutoMix's plain end-of-track fade work at the end of the queue: the
player fades the last track out while radio is asked for more; the next track is either
already in the queue when the fade ends (started by `onAudioEnded` → `playTrack`), or the
queue stops cleanly.

### 3.5 Swift port

**Models and store.**

```swift
import Foundation

struct Track: Codable, Identifiable, Hashable {
    let id: String
    var title: String
    var artist: String
    var artwork: String?
    var album: String?
    var duration: Double?
}

struct PlayEntry: Codable {
    var count: Int
    var last: TimeInterval
    var track: Track
}

struct Playlist: Codable, Identifiable, Hashable {
    let id: String
    var name: String
    var createdAt: TimeInterval
    var tracks: [Track]
}

struct LibraryStore: Codable {
    var saved: [Track] = []
    var recent: [Track] = []
    var plays: [String: PlayEntry] = [:]
    var searches: [String] = []
    var playlists: [Playlist] = []
    var autoMix: Bool = true
}

@MainActor
final class Library: ObservableObject {
    @Published var store = LibraryStore() { didSet { save() } }
    private let fileURL: URL = {
        let dir = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0]
        try? FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
        return dir.appendingPathComponent("lilt-library.json")
    }()

    init() {
        if let data = try? Data(contentsOf: fileURL),
           let decoded = try? JSONDecoder().decode(LibraryStore.self, from: data) {
            store = decoded
        }
    }

    private func save() {
        if let data = try? JSONEncoder().encode(store) { try? data.write(to: fileURL, options: .atomic) }
    }

    func recordPlay(_ track: Track) {
        let previous = store.plays[track.id]
        store.plays[track.id] = PlayEntry(
            count: min(999, (previous?.count ?? 0) + 1),
            last: Date().timeIntervalSince1970,
            track: track
        )
        if store.plays.count > 200 {
            let kept = store.plays.sorted { $0.value.last > $1.value.last }.prefix(200)
            store.plays = Dictionary(uniqueKeysWithValues: kept.map { ($0.key, $0.value) })
        }
    }

    func addRecent(_ track: Track) {
        store.recent.removeAll { $0.id == track.id }
        store.recent.insert(track, at: 0)
        if store.recent.count > 12 { store.recent = Array(store.recent.prefix(12)) }
    }

    func toggleSaved(_ track: Track) {
        if store.saved.contains(where: { $0.id == track.id }) {
            store.saved.removeAll { $0.id == track.id }
        } else {
            store.saved.insert(track, at: 0)
        }
    }
}
```

**Catalogue protocol and exact scoring.**

```swift
protocol MusicCatalog {
    func radio(trackID: String, limit: Int) async throws -> [Track]
    func search(query: String) async throws -> [Track]
}

@MainActor
final class Recommender: ObservableObject {
    enum Status { case idle, loading, ready, empty, error(String) }
    struct Section: Identifiable { let id = UUID(); let title: String; let tracks: [Track] }
    @Published private(set) var status: Status = .idle
    @Published private(set) var sections: [Section] = []
    private var loadedKey = ""
    private var requestSerial = 0
    private let catalog: MusicCatalog
    private let library: Library

    private static let seedTitles = "For you"

    init(catalog: MusicCatalog, library: Library) {
        self.catalog = catalog
        self.library = library
    }

    /// Exact port of buildSeeds().
    func seeds() -> [Track] {
        struct Entry { var track: Track; var weight: Int }
        var scores: [String: Entry] = [:]
        func add(_ track: Track, _ weight: Int) {
            var entry = scores[track.id] ?? Entry(track: track, weight: 0)
            entry.weight += weight
            entry.track = track
            scores[track.id] = entry
        }
        library.store.saved.forEach { add($0, 5) }
        library.store.playlists.forEach { playlist in playlist.tracks.forEach { add($0, 3) } }
        library.store.plays.values.forEach { entry in add(entry.track, min(5, entry.count)) }
        library.store.recent.forEach { add($0, 1) }

        let ranked = scores.values.sorted { a, b in
            if a.weight != b.weight { return a.weight > b.weight }
            let lastA = library.store.plays[a.track.id]?.last ?? 0
            let lastB = library.store.plays[b.track.id]?.last ?? 0
            return lastB > lastA
        }
        var out: [Track] = []
        var artists = Set<String>()
        for entry in ranked {
            let artist = entry.track.artist.trimmingCharacters(in: .whitespacesAndNewlines).lowercased()
            if !artist.isEmpty && artist != "unknown artist" {
                if artists.contains(artist) { continue }
                artists.insert(artist)
            }
            out.append(entry.track)
            if out.count >= 3 { break }
        }
        return out
    }

    /// Exact port of loadForYou().
    func load(force: Bool = false) async {
        let seeds = seeds()
        guard !seeds.isEmpty else {
            requestSerial += 1
            status = .empty
            sections = []
            loadedKey = ""
            return
        }
        let key = seeds.map(\.id).joined(separator: "|")
        if !force {
            if case .loading = status, loadedKey == key { return }
            if case .ready = status, loadedKey == key { return }
        }
        requestSerial += 1
        let serial = requestSerial
        loadedKey = key
        status = .loading
        sections = []

        var known = Set<String>()
        library.store.saved.forEach { known.insert($0.id) }
        library.store.recent.forEach { known.insert($0.id) }
        library.store.playlists.forEach { $0.tracks.forEach { known.insert($0.id) } }
        library.store.plays.keys.forEach { known.insert($0) }
        seeds.forEach { known.insert($0.id) }

        // Fetch one group per seed, in parallel, with the search fallback.
        var groups: [(seed: Track, tracks: [Track])] = []
        await withTaskGroup(of: (Int, [Track]).self) { group in
            for (index, seed) in seeds.enumerated() {
                group.addTask { [catalog] in
                    var tracks: [Track] = []
                    if let found = try? await catalog.radio(trackID: seed.id, limit: 20), !found.isEmpty {
                        tracks = found
                    } else if let found = try? await catalog.search(query: seed.artist.isEmpty ? seed.title : seed.artist) {
                        tracks = found
                    }
                    return (index, tracks)
                }
            }
            var collected: [Int: [Track]] = [:]
            for await (index, tracks) in group { collected[index] = tracks }
            groups = seeds.enumerated().map { ($0.element, collected[$0.offset] ?? []) }
        }
        guard serial == requestSerial else { return }

        var used = Set<String>()
        var seedSections: [Section] = []
        for item in groups {
            var fresh: [Track] = []
            for track in item.tracks {
                if known.contains(track.id) || used.contains(track.id) { continue }
                used.insert(track.id)
                fresh.append(track)
                if fresh.count >= 12 { break }
            }
            if !fresh.isEmpty {
                let artist = item.seed.artist.trimmingCharacters(in: .whitespacesAndNewlines)
                let title = (artist.isEmpty || artist.lowercased() == "unknown artist")
                    ? "More like “\(item.seed.title)”"
                    : "More like \(artist)"
                seedSections.append(Section(title: title, tracks: fresh))
            }
        }

        if seedSections.isEmpty {
            let allFailed = groups.allSatisfy { $0.tracks.isEmpty }
            status = allFailed ? .error("Could not load picks right now.") : .ready
            sections = []
            return
        }

        // "Made for you": round-robin across seed sections, max 18.
        var mix: [Track] = []
        var mixSeen = Set<String>()
        for i in 0..<12 {
            var added = false
            for section in seedSections where i < section.tracks.count {
                let track = section.tracks[i]
                if mixSeen.contains(track.id) { continue }
                mixSeen.insert(track.id)
                mix.append(track)
                added = true
                if mix.count >= 18 { break }
            }
            if !added || mix.count >= 18 { break }
        }
        sections = [Section(title: "Made for you", tracks: mix)] + seedSections
        status = .ready
    }
}
```

Notes for the iOS data source:

- **Server route (recommended for a like-for-like app).** Keep `lib/youtubeCatalog.cjs`
  running on a server you operate (it already fetches YouTube Music radio/search), expose
  `GET /radio?trackId=…&limit=…` and `GET /search?q=…`, and implement `MusicCatalog` with
  `URLSession` + `JSONDecoder`. Never ship the InnerTube calls or stream extraction in the
  iOS app.
- **MusicKit route (Apple Music).** Use MusicKit for iOS 16+: `MusicCatalogSearchRequest`
  for search, `MusicPersonalRecommendationsRequest` for Apple's own picks, and
  `MusicRecentlyPlayedRequest`; then build "Made for you" from those with the same
  round-robin code if you want. Radio-style continuation can be built by queueing related
  songs; keep the seed scoring from `LibraryStore` (saved, playlists, plays, recent) so
  the "For you" page behaves the same. Playback then goes through `MusicPlayer` /
  `ApplicationMusicPlayer`, not your own AutoMix engine, unless the tracks are your own
  audio files.
- Keep the three statuses separate (loading / ready / empty / error) and show the same
  messages; the refresh button calls `load(force: true)`.
- Persist the library as a JSON file (or SwiftData) with the same fields; write after
  each change.

#### Swift code status (recommendations)

| Swift item | Status | Missing / to check |
|---|---|---|
| `Track`, `PlayEntry`, `Playlist`, `LibraryStore`, `Library` | Outline; **not compiled** | Check the saved/recent/plays limits (12 recent, 200 plays, saved unlimited) and that `save()` is not called once per field change in a loop; match the JS `recordPlay` order (increment, trim by `last` desc) |
| `Recommender` | Outline; **not compiled** | Check: seed order and tie-breaks; the empty/loading/ready/error states; the stale-response guard (`serial`); that sections keep order `Made for you`, then the seed sections in seed order; the 12-per-section cap and 18-in-the-mix cap; that `known` includes seeds. `AnyCancellable`/async re-entrancy must stop an older load from writing after a newer one |
| `MusicCatalog` backends | **Missing** | Write `BackendCatalog` (`URLSession` + `JSONDecoder`, endpoints `/radio`, `/search`, `/resolve`) or `MusicKitCatalog`; map errors to the messages `Could not load picks right now.` and `No new picks right now…` |
| Radio continuation | Described, **no Swift code** | Implement `loadRadioNext(limit: 15)`: append unknown tracks, play the next one if asked, clean stop (`finishRadioWithoutNext`) and toast `Queue is empty.` on empty/error; guard with a loading flag |
| For you UI | Not started | Shelves with Play all, card rail with the same hover motion; skeleton rows while loading; refresh button calls `load(force: true)` |

---

## 4. Lyrics animations

### 4.1 Lyrics fetch and parse

Lyrics come from **LRCLIB** (`https://lrclib.net`) in the main process
(`lib/lyricsService.cjs`, `main.js` 188–246). The renderer calls
`catalog('lyrics', { title, artist, duration, album })`; main caches results in memory by
`title|artist|album|roundedDuration`.

`findLyrics(track, { audioDuration })`:

1. Duration = the playing audio's duration if usable, else the track's duration.
2. Exact lookup: `GET /api/get?track_name=…&artist_name=…[&album_name=…][&duration=round(s)]`.
   If the record has usable lyrics and is **word-synced** and passes `isAcceptable`,
   return it immediately.
3. `searchLyrics`: `GET /api/search?track_name=…&artist_name=…`; if empty, retry with
   `q="{title} {artist}"`.
4. Filter candidates to those with usable lyrics, dedupe by id (keep the higher sync
   level), then filter by `isAcceptable(record, track, duration)`:
   - duration within `max(3, min(8, 3% of duration))` seconds when the record has a
     duration;
   - if the record has timestamps, `timestampsFit`: the first line must be between −1 s
     and `max(12 s, 0.35 × duration)`, the last line must be at least 35% of the duration
     and no more than duration + 2 s; every line must fit inside the track, and word times
     must be ordered and within bounds.
5. Prefer **word-synced** (`lyricsfile` YAML) > **line-synced** (LRC) > plain, choosing
   the highest `scoreRecord` among the eligible ones of that level. `scoreRecord` gives
   points for exact/contains title and artist matches and a duration match, and
   subtracts duration differences and missing coverage.
6. Returns a payload for the renderer:

```js
{
  id, trackName, artistName, albumName, duration,
  syncedLyrics, plainLyrics, lyricsfile, instrumental,
  syncLevel, wordSynced, synced,
  lines: [{ time: number|null, text: string }, ...],
}
```

`synchronized` formats:

- **LRC** (`parseLyrics`): `[mm:ss.xx]` timestamps and `<mm:ss.xx>` word tags.
- **Lyricsfile YAML** (`parseLyricsFile`): lines with start/end times and per-word times
  (a small YAML parser is in the service).
- **Plain text**: no times → `synced: false`; the fullscreen shows plain lyrics with no
  auto-scroll, no pop and no seek buttons.
- Instrumental tracks: status `instrumental`.

The renderer maps the payload into `state.lyrics` (`lyricsStateFromPayload`: status
`ready`, `lines` as `{ time (seconds|null), text }`, `synced`, `wordSynced`), caches it
per track id in `state.lyricsMap`, and renders `.lyric-line` buttons (synced) or divs
(plain). The fullscreen notch shows the source label (`LRCLIB · lyricsfile`, `LRCLIB`,
`LRCLIB · Plain`) and a timing offset control (−0.1 s / +0.1 s, ±60 s range;
`state.lyricsOffsetMs`).

### 4.2 Motion engine (comments name the original Swift sources)

`renderer.js` 3105–3629 says this engine was ported from the Lilt iOS code:
`ios/LyricSettleCore/LinerLyricsCore.swift` and `ios/MOTIF/LinerLyricsCanvas.swift`.
The math:

**Constants**

| Name | Value |
|---|---|
| `LYRICS_TARGET_RATIO` | 0.5 (active line centred at 50% of the viewport) |
| `LYRICS_TIME_OFFSET_MS` | 500 (the plan looks half a second ahead) |
| `LYRICS_EARLY_CONSIDER_MS` | 540 |
| `LYRICS_ENDING_THRESHOLD_MS` | 500 |
| `LYRICS_GLIDE_BASE_MS` | 750 |
| `LYRICS_GLIDE_MAX_MS` | 1900 |
| `LYRICS_GLIDE_MIN_PX` | 2 |
| `LYRICS_ACTIVE_SPRING` | response 0.36 s, dampingFraction 0.58, delay 0 |
| `LYRICS_ACTIVE_SCALE_BOOST` | 0.05 (active line scales to 1.05) |
| Scroll easing | cubic-bezier(0.86, 0, 0.2, 1) |

**Boxes and plan (`measureLyricsBoxes`, `lyricsPlanActive`, `lyricsPlanAnchor`,
`lyricsScrollTarget`)**

- Boxes are measured once from layout: `top` (offsetTop), `height`, `startMs`,
  `nextStartMs`; `endMs = max(startMs + 400, nextStartMs)`; the last line's next start is
  `startMs + 8000` when unknown.
- `scrollTime = currentTime + 0.5 s` (plus the user's offset).
- **Active lines**: line `i` is active when
  `scrollTime ≥ startMs_i − 540` and
  (`scrollTime < nextStartMs_i` or `scrollTime < endMs_i`). If none are active, line 0.
- **Sung lines**: active lines that have not ended (with a 500 ms threshold, keeping the
  last active line).
- **Anchor**: the running (currently sounding) sung line, else the latest started line,
  else the first sung line.
- **Target scrollTop**: centre of the sung lines' midpoints minus
  `viewportHeight × 0.5`; then clamp so the last sung line's bottom is inside the
  viewport; then clamp to the last sung line's top, the first sung line's top, the anchor
  bottom inside the viewport, and the anchor's top. `overflows` is true when the span
  from the first to the last sung line is taller than the viewport.
- Content gets bottom padding of `max(40, round(viewportHeight × 0.5))` px so the final
  lines can reach the centre.

**Follower (`lyricsFollowerDecide`) — when to scroll**

State: `{ committed: number[], pinned: number|null, lastTimeMs, forced }`.

- A **jump** is a time change of more than 500 ms since the last call (seek/track start).
- A line **entered**: an active line is not yet in `committed` and `scrollTime ≥ startMs`.
- The **pinned group ended**: the pinned anchor is no longer the target anchor, or it is
  no longer active or has ended.
- Glide only when forced, jumped, entered or pinned ended. Otherwise return "no move".
  On a move, save `committed = active`, pin the anchor when the sung group overflows the
  viewport, and return the target `scrollTop`.

**Scroll motion (`lyricsMotionGlideTo`, `applyLyricsGlideOffsets`) — the "weight"**

- The scroll container's `scrollTop` jumps to the target immediately. The *lines* then
  glide into place visually, so the move has stretch and weight.
- Each move appends a glide `{ delta, startedAt, anchor }`. For each line, its offset is
  the sum of `delta × (1 − ease(progress))` over active glides, where
  `progress = clamp((now − startedAt) / duration, 0, 1)` and `ease` is the
  cubic-bezier(0.86, 0, 0.2, 1) curve.
- Per-line duration (`lyricsGlideDuration`) depends on the distance in lines from the
  anchor:
  - line **above** the anchor moving with the content (relative index < 0, delta ≥ 0,
    or relative index > 0, delta < 0): `750 + min(distance, 6) × 20` ms;
  - otherwise (below / moving against): `750 + ln(distance + 2) × 80 + (distance + 1) × 20` ms.
  - Glides older than 1900 ms are dropped.
- A move of 2 px or less jumps with no glide.
- Each line has `transform: translateY(var(--glide, 0px))` and `will-change: transform, scale`.

**Active-line pop (`updateLyricsPop`)**

- Each line has `scale: var(--pop, 1)` with `transform-origin: left center`.
- When a line is active, its scale follows the damped spring
  `1 + 0.05 × springProgress(elapsedSinceLineStart, response 0.36, damping 0.58)`.
  `springProgress` is the step response of a damped spring:

```js
omega = 2π / response
dampedOmega = omega · sqrt(1 − damping²)
value = 1 − e^(−damping·omega·t) · (cos(dampedOmega·t) + (damping·omega / dampedOmega) · sin(dampedOmega·t))
progress = max(0, value)
```

  with `damping = clamp(dampingFraction, 0.05, 0.95)`, `response ≥ 0.05`, `t = elapsed − delay`.
- Only the active line has a non-1 scale; others reset to 1. The pop is marked "moving"
  while `elapsed < 1.5 s` and the progress is not yet settled (settled = within 0.005 of 1).
- **Paused** audio: set the active scale to 1.05 and stop moving (so the frame loop can
  stop).
- **Reduce motion**: same — active line at 1.05, no animation frames.

**Active state CSS**

- Inactive lines: `opacity: 0.38`; hover `0.72`; active `opacity: 1`
  (`transition: opacity 0.32s ease, color 0.25s ease`).
- A 2 px wide, 25 px tall capsule at `left: 24px; top: 14px` before the active line:
  `transform: scaleY(0)` → `scaleY(1)` with
  `transition: transform 0.34s var(--m-snappy)` (layer I override; the base rule is
  0.36 s cubic-bezier(0.34, 1.56, 0.64, 1)).
- Typography: serif stack ("New York", "Iowan Old Style", Palatino, Georgia, serif),
  29 px, weight 600, line-height 1.36, letter-spacing −0.35 px, padding
  `10px 0 10px 38px`; line text has `m-fade-in 0.3s` opacity animation per line.
- Edge fog: `.lyrics-viewport::before/::after` are 22% (top) and 26% (bottom) height
  bars with `backdrop-filter: blur(6px)` and a mask gradient; they fade in
  (opacity transition 0.45 s cubic-bezier(0.22, 1, 0.36, 1)) when the scroll is not at
  the top / not at the bottom (`is-at-top`, `is-at-bottom` classes, 4 px threshold).

**Frame driver (`stepLyricsFrame`) — when it runs (performance rule)**

- A `requestAnimationFrame` loop exists only while something moves: active glides, wheel
  fling, active pop, or "keep running" = synced + fullscreen open + playing.
- Each frame: sync the active index (first line with `time ≤ current + 0.12`);
  apply the follower unless the user recently scrolled manually; apply glides; update the
  pop; update edge classes; continue only if still needed.
- The loop stops on close, pause, or when nothing moves. When the audio is paused, the
  active line settles at 1.05 so the loop stops.

**Interaction**

- Click a synced line: if a blend is active, abort it; seek audio to `line.time`;
  resume follow; clear the active class; update the timeline.
- Manual scroll: `scrollLyricsBy` moves the scroll directly and adds fling velocity
  (`fling = fling × 0.4 + delta × 0.004`, capped ±4.5); the fling decays each frame by
  `exp(−deltaMs / 500)` until it reaches the edge or speed < 0.005. Manual scrolling
  pauses the follower for 6 seconds (`lyricsFreeUntil = now + 6000`), then the follower
  resets and snaps back on the next line.
- Selecting a line or seeking calls `updateLyricsActive(true)` and restarts the frame
  loop if the fullscreen is open.

### 4.3 Swift port

Because the JS engine says it was ported *from* Swift (`LinerLyricsCore.swift`,
`LinerLyricsCanvas.swift`), the cleanest port is to go back to those files if you still
have them. If not, the following translates the JS.

**Pure core (`LyricsCore.swift`).**

```swift
import Foundation

enum LyricsCore {
    static let targetRatio = 0.5
    static let timeOffsetMs = 500.0
    static let earlyConsiderMs = 540.0
    static let endingThresholdMs = 500.0
    static let glideBaseMs = 750.0
    static let glideMaxMs = 1900.0
    static let glideMinPx = 2.0
    static let activeResponse = 0.36
    static let activeDamping = 0.58
    static let activeScaleBoost = 0.05

    struct Line { var time: Double?; var text: String }
    struct Box { var top: Double; var height: Double; var startMs: Double; var endMs: Double; var nextStartMs: Double }
    struct Target { var active: [Int]; var scrollTop: Double; var anchor: Int; var overflows: Bool }

    /// LinerEasing.scroll: cubic-bezier(0.86, 0, 0.2, 1).
    static let easeScroll: (Double) -> Double = makeCubicBezier(0.86, 0.0, 0.2, 1.0)

    static func makeCubicBezier(_ x1: Double, _ y1: Double, _ x2: Double, _ y2: Double) -> (Double) -> Double {
        let ax = 3 * x1 - 3 * x2 + 1, bx = 3 * x2 - 6 * x1, cx = 3 * x1
        let ay = 3 * y1 - 3 * y2 + 1, by = 3 * y2 - 6 * y1, cy = 3 * y1
        func sampleX(_ t: Double) -> Double { ((ax * t + bx) * t + cx) * t }
        func sampleY(_ t: Double) -> Double { ((ay * t + by) * t + cy) * t }
        func slopeX(_ t: Double) -> Double { (3 * ax * t + 2 * bx) * t + cx }
        return { progress in
            let x = max(0, min(1, progress))
            if x == 0 || x == 1 { return x }
            var t = x
            for _ in 0..<6 {
                let error = sampleX(t) - x
                let slope = slopeX(t)
                if abs(error) < 1e-5 || abs(slope) < 1e-6 { break }
                t -= error / slope
            }
            if t >= 0 && t <= 1 && abs(sampleX(t) - x) < 1e-4 { return sampleY(t) }
            var low = 0.0, high = 1.0
            t = x
            for _ in 0..<20 { if sampleX(t) < x { low = t } else { high = t }; t = (low + high) / 2 }
            return sampleY(t)
        }
    }

    /// LyricSettle.progress: damped spring step response.
    static func springProgress(elapsed: Double, response: Double = activeResponse,
                               dampingFraction: Double = activeDamping, delay: Double = 0) -> Double {
        let t = elapsed - delay
        if t <= 0 { return 0 }
        let d = min(max(dampingFraction, 0.05), 0.95)
        let r = max(response, 0.05)
        let omega = 2 * Double.pi / r
        let dampedOmega = omega * (1 - d * d).squareRoot()
        let decay = exp(-d * omega * t)
        let value = 1 - decay * (cos(dampedOmega * t) + (d * omega / dampedOmega) * sin(dampedOmega * t))
        return max(0, value)
    }

    static func boxes(for lines: [Line], tops: [Double], heights: [Double]) -> [Box] {
        var out: [Box] = []
        for (index, line) in lines.enumerated() {
            let start = (line.time ?? 0) * 1000
            let nextStart: Double
            if index + 1 < lines.count, let nextTime = lines[index + 1].time { nextStart = nextTime * 1000 }
            else { nextStart = start + 8000 }
            out.append(Box(top: tops[index], height: heights[index], startMs: start,
                           endMs: max(start + 400, nextStart), nextStartMs: nextStart))
        }
        return out
    }

    static func planActive(_ boxes: [Box], _ scrollTime: Double) -> [Int] {
        var active: [Int] = []
        for (i, box) in boxes.enumerated() {
            if scrollTime >= box.startMs - earlyConsiderMs &&
               (scrollTime < box.nextStartMs || scrollTime < box.endMs) { active.append(i) }
        }
        if active.isEmpty && !boxes.isEmpty { return [0] }
        return active
    }

    static func planAnchor(_ boxes: [Box], _ sung: [Int], _ scrollTime: Double) -> Int {
        let running = sung.filter { boxes[$0].startMs <= scrollTime && scrollTime < boxes[$0].endMs }
        if let last = running.last { return last }
        let started = sung.filter { boxes[$0].startMs <= scrollTime }
        if let last = started.last { return last }
        return sung.first ?? 0
    }

    static func scrollTarget(_ boxes: [Box], _ scrollTime: Double, viewportHeight: Double) -> Target {
        guard !boxes.isEmpty else { return Target(active: [], scrollTop: 0, anchor: 0, overflows: false) }
        let active = planActive(boxes, scrollTime)
        let sung = active.filter { scrollTime < boxes[$0].endMs - endingThresholdMs || $0 == active.last }
        let anchorIndex = planAnchor(boxes, sung, scrollTime)
        guard let firstIndex = sung.first, let lastIndex = sung.last else {
            return Target(active: active, scrollTop: 0, anchor: anchorIndex, overflows: false)
        }
        let first = boxes[firstIndex], last = boxes[lastIndex], anchor = boxes[anchorIndex]
        var centre = 0.0
        for index in sung { centre += boxes[index].top + boxes[index].height / 2 }
        centre /= Double(sung.count)
        var scrollTop = centre - viewportHeight * targetRatio
        scrollTop = max(scrollTop, last.top + last.height - viewportHeight)
        scrollTop = min(scrollTop, last.top)
        scrollTop = min(scrollTop, first.top)
        scrollTop = max(scrollTop, anchor.top + anchor.height - viewportHeight)
        scrollTop = min(scrollTop, anchor.top)
        return Target(active: active, scrollTop: scrollTop, anchor: anchorIndex,
                      overflows: last.top + last.height - first.top > viewportHeight)
    }

    struct Follower: Equatable {
        var committed: [Int] = []
        var pinned: Int? = nil
        var lastTimeMs: Double? = nil
        var forced: Bool = true
    }

    struct FollowerDecision { var scrollTop: Double; var anchor: Int }

    static func decide(follower: inout Follower, boxes: [Box], timeMs: Double, viewportHeight: Double) -> FollowerDecision? {
        guard !boxes.isEmpty else { return nil }
        let scrollTime = timeMs + timeOffsetMs
        let jumped: Bool
        if let last = follower.lastTimeMs { jumped = abs(timeMs - last) > 500 } else { jumped = true }
        follower.lastTimeMs = timeMs
        let target = scrollTarget(boxes, scrollTime, viewportHeight: viewportHeight)
        let entered = target.active.contains { index in
            !follower.committed.contains(index) && scrollTime >= boxes[index].startMs
        }
        let pinnedEnded: Bool
        if let pinned = follower.pinned {
            pinnedEnded = pinned != target.anchor && (!target.active.contains(pinned) || scrollTime >= boxes[pinned].endMs)
        } else { pinnedEnded = false }
        if !follower.forced && !jumped && !entered && !pinnedEnded { return nil }
        follower.forced = false
        follower.committed = target.active
        follower.pinned = target.overflows ? target.anchor : nil
        return FollowerDecision(scrollTop: target.scrollTop, anchor: target.active.last ?? 0)
    }

    static func glideDuration(relativeIndex: Int, delta: Double) -> Double {
        let distance = Double(abs(relativeIndex))
        let above = (relativeIndex < 0 && delta >= 0) || (relativeIndex > 0 && delta < 0)
        if above { return glideBaseMs + min(distance, 6) * 20 }
        return glideBaseMs + log(distance + 2) * 80 + (distance + 1) * 20
    }
}
```

**View layer.**

- Layout: a vertical stack/table of the lyric lines inside a clipped `UIScrollView`
  (best exact match) or `ScrollView` with `.scrollDisabled(true)` and your own offset via
  `contentOffset` through `UIViewRepresentable`. Content bottom inset = half the viewport
  height (min 40 pt) so the last lines can centre.
- A `CADisplayLink` (or SwiftUI `TimelineView(.animation)`) runs the engine while needed:
  - Compute the plan/follower decision from the player's current time (seconds × 1000)
    plus `lyricsOffsetMs`.
  - If a move is decided, append `Glide(delta: target − position, startedAt: now, anchor: anchor)`
    and set the scroll view's `contentOffset.y = target` (clamped 0…max).
  - For each line, `offsetY = Σ delta × (1 − easeScroll(progress))` over live glides;
    `line.transform = CGAffineTransform(translationX: 0, y: offsetY)`
    and `scale = active ? 1 + 0.05 × springProgress(elapsed) : 1`.
  - Update `isActive` (opacity 1 vs 0.38, capsule `scaleY` 1 vs 0 with the 0.34 s snappy
    spring/animation), and the top/bottom fog (blurred masked gradient views fading over
    0.45 s).
  - Keep running only while glides exist, the pop is settling (< 1.5 s), a fling is active,
    or the screen is visible and audio is playing. Pause the display link when audio pauses
    after setting the active line scale to 1.05.
- Manual scroll: use the scroll view's delegate; on drag, pause the follower for 6 s and
  compute fling velocity with the same decay (`v = v·exp(−dt/500)`, add
  `v = v·0.4 + delta·0.004`, clamp ±4.5); apply `scrollBy` from the display link.
- Line taps: seek the audio player to `line.time` (seconds), abort any AutoMix blend,
  restart the follower and the frame link.
- Reduce Motion (`UIAccessibility.isReduceMotionEnabled`): no glides, no scale spring;
  active line at 1.05, follow scroll jumps directly on line changes, keep the 0.32 s
  opacity fade and capsule show.

Styling constants from CSS to copy: font (New York / Iowan Old Style / Palatino /
Georgia), 29 pt semibold, line height 1.36 (≈ 39.4 pt), tracking −0.35 pt, line padding
top/bottom 10 pt and leading 38 pt, capsule 2 × 25 pt at x = 24 pt, y = 14 pt, corner 2 pt;
opacity 0.38 / 0.72 / 1; edge fog heights 22% and 26% with blur 6 pt and a mask gradient.

**Fetching lyrics in Swift.** Use `URLSession` with the same LRCLIB endpoints as
`lib/lyricsService.cjs` (`/api/get`, `/api/search`) and the same `User-Agent`; parse LRC
(`[mm:ss.xx]` and `<mm:ss.xx>` word tags) and the Lyricsfile YAML into
`{ time, text }` plus optional word timings. `lib/lyricsService.cjs` is self-contained
except for the transport callback: it can be ported nearly line for line (parser + acceptance
rules + scoring), or you can move it to your backend and return the already-parsed JSON
payload that the renderer expects (`lines`, `synced`, `wordSynced`, `syncLevel`, …).

#### Swift code status (lyrics)

| Swift item | Status | Missing / to check |
|---|---|---|
| `LyricsCore` (4.3) | Translation of the JS engine; **not compiled** | Compile; compare `scrollTarget`, `decide`, `glideDuration`, `springProgress` and `easeScroll` against the JS on the same inputs (for example 20 timed lines, a 500 px viewport, seeks, line entries). Keep UI out of the core |
| View layer | **Description only — no code** | Write the scroll view + display link: per-line `translateY` from glides, `scale` from the pop spring, active line, capsule, edge fog, taps to seek, manual scroll with the 6 s pause and fling (`v = v·0.4 + delta·0.004`, clamp ±4.5, decay `exp(−dt/500)`), content bottom padding = max(40, viewport/2), `is-at-top`/`is-at-bottom` (4 px) |
| Frame loop rules | Described | The display link must run only while: glides exist, pop is moving (< 1.5 s), fling is active, or (fullscreen visible and audio playing). On pause set the active line scale to 1.05 and stop |
| LRCLIB client + parsers | **Missing as Swift** | Port `lib/lyricsService.cjs` (`/api/get`, `/api/search`, LRC `[mm:ss.xx]` + `<mm:ss.xx>`, Lyricsfile YAML, sync levels 0–3, `isAcceptable`, `scoreRecord`) or return the same payload from your server. Keep the same `User-Agent` and duration tolerance: `max(3, min(8, duration·0.03))` s |
| Offset and labels | Described, no code | ±0.1 s buttons (range ±60 s), reset on track change, source label (`LRCLIB · lyricsfile`, `LRCLIB`, `LRCLIB · Plain`), plain-lyrics mode (no scroll plan, no pop, no seek) |
| Reduce Motion | Described, no code | No glides/spring; active line at 1.05; direct jumps; keep opacity fade and capsule |

---

## 5. Motion and the bounce

All motion lives in two appended CSS layers at the end of `styles.css`: layer I (7735–8388)
and layer II (8390–8803). The motion cleanup block (7534–7733) first sets
`animation: none !important` on everything, then layers I and II re-enable only the chosen
motion. Old decorative animations stay off. Orbs do not move. The reduced-motion blocks at
the end of each layer turn movement off and keep colour/opacity feedback.

### 5.1 Spring tokens (from `:root` in layer I)

| Token | SwiftUI spring | Settles | Overshoot | Used for |
|---|---|---|---|---|
| `--m-smooth` | response 0.5, bounce 0 | 735 ms | 0% | pages, fullscreen sheet, art/text rise |
| `--m-snappy` | response 0.5, bounce 0.15 | 697 ms | 0.6% | card lift, dialog in, progress knob, capsule |
| `--m-bouncy` | response 0.5, bounce 0.3 | 819 ms | 4.6% | like heart, badge |
| `--m-quick` | response 0.32, bounce 0 | 471 ms | 0% | popovers, menus, toast, icon-in, text-in |
| `--m-press` | response 0.14, bounce 0 | 160 ms | 0% | press (tight, no bounce) |
| `--m-release` | response 0.35, bounce 0.35 | 612 ms | 6.8% | release bounce, hover growth, play/pause replace |

Bounce lives only on release. Press is short and critically damped.

Other durations: `--m-smooth-dur: 735ms`, `--m-snappy-dur: 697ms`, `--m-quick-dur: 471ms`,
`--m-press-dur: 160ms`, `--m-release-dur: 612ms`. Easing: `--m-ease` =
cubic-bezier(0.25, 0.1, 0.3, 1) (movement), `--m-fade` = cubic-bezier(0.4, 0, 0.6, 1)
(fades). `--apple-ease` is also set to the movement curve so older colour transitions
share it. Only transform, translate, scale, opacity and colour/shadow animate.

Each button gets `--btn-spring: 612ms var(--m-release)` normally; while `:active` it
changes to `160ms var(--m-press)`.

### 5.2 Play/Pause: SF Symbols Replace (Down-Up)

Both glyphs (`icon-play`, `icon-pause`, plus `icon-spinner`) stay in the DOM on the main
play/pause buttons of the dock and fullscreen player, stacked absolutely inside the
button:

- Resting hidden glyph: `opacity: 0; scale: 0.4; translate: 1px 0` (for play);
  transition `opacity 0.12s var(--m-fade), scale 0.16s var(--m-press)`.
- Visible glyph: `opacity: 1; scale: 1`; transition
  `opacity 0.16s var(--m-fade), scale 612ms var(--m-release)`.
- `.player[data-state="playing"]` shows pause (and hides play with the press spring);
  loading shows the spinner (opacity fade 0.12 s + spin 0.9 s);
  idle/paused shows play.
- Net effect: the outgoing glyph shrinks quickly (press spring) and the incoming glyph
  grows with the elastic release spring — Apple's Replace (Down-Up) symbol transition.

### 5.3 SF Symbols Bounce (confirmations)

`@keyframes m-bounce` (0.6 s, `var(--m-ease)`): `scale` 1 → 1.22 (28%) → 0.94 (52%) →
1.06 (72%) → 0.98 (88%) → 1 (100%), run with `both`.

Applied to:

- `.icon-btn.is-bouncing svg`: the JS `pulseIcon(button)` removes the class, forces a
  reflow (`void button.offsetWidth`), re-adds it, and removes it on `animationend`.
  Used when a track is saved (`syncSaveButtons`), downloaded (`syncDownloadButtons`) or
  added to the queue (`pulseIcon` in the save/download/queue handlers).
- `#queue-btn.is-active svg`, `.player .automix-btn.is-active svg`,
  `#fullscreen-shuffle.is-active svg`, `#fullscreen-repeat.is-active svg`: bounce when the
  class `is-active` is present (AutoMix is on by default, so it bounces at start).

Other confirmation animations in layer I (all under `prefers-reduced-motion: no-preference`):

| Trigger | Keyframe | Timing |
|---|---|---|
| Saved heart gains `is-active` (`.player-fav`, `#player-favorite`, `.fullscreen-fav`) | `m-like`: scale 0.55 → 1 | 0.6 s bouncy |
| Tool badge bump (`.tool-badge.is-bumping`, queue count) | `m-badge`: scale 0.5 → 1 | 0.55 s bouncy |
| Active nav icon (`.nav-btn.is-active svg`) | `m-icon-in`: scale 0.78 → 1 | 0.45 s quick |
| Artwork change (`.player-art.is-popping`, `.fullscreen-art.is-popping`) | `m-art-in`: opacity 0.35, scale 0.94 → 1 | 0.735 s smooth |
| Meta text change (`.player-meta.is-popping`, `.fullscreen-meta-text.is-popping`) | `m-text-in`: opacity 0 → 1, translateY 5px → 0 | 0.471 s quick |
| Queue row switched (`.queue-item.is-switching`) | `m-row-settle`: opacity 0.4, translateY 4px → 1, 0 | 0.471 s quick |
| Playlist name validation (`.playlist-dialog input.is-shaking`) | `m-shake`: translateX ±5/4/3/2/1 px | 0.36 s ease |
| Lyric line text (`.lyric-text`) | `m-fade-in`: opacity 0 → 1 | 0.3 s fade |
| Loading (spinner, skeleton) | `spin 1s linear infinite`, `skeleton-pulse 1.5s ease-in-out infinite` | kept on purpose |

### 5.4 Hover, press and the card lift (layer II)

`@media (prefers-reduced-motion: no-preference)`:

- Hover scale (release spring): `.icon-btn` 1.08, `.sidebar-tool` 1.06, `.win-btn svg`
  1.12, dock/fullscreen prev/next/automix/volume etc. 1.08, main play/pause 1.05,
  `.player-art` 1.03, `.track-art` 1.05, `.playlist-card-play` 1.08, `.shelf-play` 1.04,
  `.card` lifts `translate: 0 -3px` (0.45 s snappy), `.playlist-card-main` −2 px.
- Card cover zoom: `.card:hover .card-art img` `transform: scale(1.05)` over 0.65 s
  smooth; the card's play badge fades in and slides up from `translateY(6px) scale(0.86)`
  over 0.42 s release.
- Shelf "Play all": slides down 5 px to 0 and fades in (0.45 s snappy).
- Press depth: every button gets `scale` 0.95 (with the press spring); cards
  `.card`, `.playlist-card`, `.playlist-card-main` 0.985; artwork `.player-art` 0.97;
  icon buttons and dock controls 0.92; `.shelf-play` 0.95; `.track-art` 0.95;
  `.nav-btn` 0.94.
- Artwork response on play/pause: `.player-art img` / `.fullscreen-art img` scale 0.94
  while `[data-state="paused"]`, release spring 612 ms; back to 1 when playing.

### 5.5 Pages, sheets, popovers, dialogs, toast (layer I)

| Element | Animation | Timing |
|---|---|---|
| `.page.is-entering`, `.playlist-detail.is-entering` | `m-page-in`: opacity 0, translateY 7px → 1, 0 | 735 ms smooth |
| `.fullscreen-player` | closed: `translateY(16px) scale(0.97)`, `opacity 0`; open: none, opacity 1 | opacity 0.26 s fade, transform 735 ms smooth |
| Fullscreen left children (1–5) | `m-rise-in`: opacity 0, translateY 10px → 1, 0, staggered 0/45/90/135/180 ms | 0.55 s smooth |
| `.fullscreen-right` (lyrics column) | `m-rise-in` with 90 ms delay | 0.6 s smooth |
| `.queue-panel`, `.sleep-menu` | `m-popover-in` from `translateY(6px) scale(0.97)` | 471 ms quick |
| `.playlist-menu` | `m-menu-in` from `translateY(-4px) scale(0.96)` | 471 ms quick |
| Menus/popovers closing (`.is-closing`) | `m-popover-out` / `m-menu-out` to opacity 0, translateY ±4 px, scale 0.98 | 0.16 s ease |
| `.shortcuts-panel` | `translateY(10px) scale(0.96)` → none | 471 ms quick |
| Dialog backdrop | `m-fade-in` | 0.24 s fade |
| `.playlist-dialog` | `m-dialog-in` from `translateY(10px) scale(0.94)` | 697 ms snappy |
| Dialog closing | `m-fade-out` / `m-dialog-out` (faster than entrance) | 0.16 s ease |
| `.toast` | hidden: `translate(-50%, 10px) scale(0.96)`; visible: `translate(-50%, 0) scale(1)` | opacity/visibility 0.24 s, transform 0.5 s quick |
| `.icon-btn.is-busy svg`, loading spinner | `spin` | 1 s / 0.9 s / 0.8 s linear infinite |
| `.skeleton-wrap` | `skeleton-pulse` | 1.5 s ease-in-out infinite |

`prefers-reduced-motion: reduce`: page/popover/menu/dialog/fullscreen/lyric animations
are none; fades remain; transform movement removed; scale none. In layer II's reduced
block the hover/press scales and the active-line pop transitions are dropped, and
Replace transitions are `none`.

### 5.6 Swift port of motion

**Tokens:**

```swift
import SwiftUI

enum Motion {
    static let smooth = Animation.spring(response: 0.5, dampingFraction: 1.0)        // bounce 0
    static let snappy = Animation.spring(response: 0.5, dampingFraction: 0.85)       // bounce 0.15
    static let bouncy = Animation.spring(response: 0.5, dampingFraction: 0.70)       // bounce 0.3
    static let quick = Animation.spring(response: 0.32, dampingFraction: 1.0)        // 471 ms
    static let press = Animation.spring(response: 0.14, dampingFraction: 1.0)        // 160 ms
    static let release = Animation.spring(response: 0.35, dampingFraction: 0.65)     // bounce 0.35, 612 ms
    static let fade = Animation.easeInOut(duration: 0.24)
    static let appleEase = Animation.timingCurve(0.25, 0.1, 0.3, 1)
    static let fadeCurve = Animation.timingCurve(0.4, 0.0, 0.6, 1)
}
```

SwiftUI's `bounce` parameter and `dampingFraction` relate as
`dampingFraction = 1 − bounce`, so use the fractions above to match the CSS springs.
The CSS `linear(...)` tokens were sampled from SwiftUI springs with response 0.5 s, so
using SwiftUI springs directly on iOS gives the original feel.

**Press/release physics.** A button style that mirrors layer II:

```swift
struct PressScaleButtonStyle: ButtonStyle {
    var pressedScale: CGFloat = 0.92
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .scaleEffect(reduceMotion ? 1 : (configuration.isPressed ? pressedScale : 1))
            .animation(configuration.isPressed ? Motion.press : Motion.release,
                       value: configuration.isPressed)
    }
}

// Usage: Button { ... } label: { Image(systemName: "backward.fill") }
//          .buttonStyle(PressScaleButtonStyle(pressedScale: 0.92))
```

Press depths by control: icon/dock/fullscreen controls 0.92, shelf play/pill 0.95,
nav tabs 0.94, artwork 0.97, cards 0.985, play/pause 0.92 (hover growth 1.05, others 1.08).
If you want hover effects on iPadOS/Mac Catalyst: `.onHover` with a `@State` scale (release
spring) or `.hoverEffect(.lift)` on iPadOS.

**Play/Pause Replace.** Keep one button and let SwiftUI crossfade the symbol:

```swift
Button { controller.togglePlay() } label: {
    Image(systemName: isPlaying ? "pause.fill" : "play.fill")
        .font(.system(size: 30, weight: .semibold))
        .contentTransition(.symbolEffect(.replace.downUp))
}
.animation(Motion.release, value: isPlaying)
```

(If your deployment target is iOS 16, use `.contentTransition(.symbolEffect(.replace))`
and a `.scaleEffect` driven by state with `Motion.press`/`Motion.release` to reproduce
the Down-Up shrink/grow.)

**Bounce.** Native SF Symbols bounce:

```swift
Image(systemName: saved ? "heart.fill" : "heart")
    .symbolEffect(.bounce, options: .nonRepeating, value: bounceTrigger)
    .symbolEffect(.scale.up.byLayer, options: .nonRepeating, value: pressTrigger)
```

where `bounceTrigger` increments each time the action confirms (saved, downloaded, queued,
AutoMix/shuffle/repeat switched on). If you want the exact CSS keyframe bounce instead of
the system bounce:

```swift
struct SymbolBounce: ViewModifier {
    let trigger: Int
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    let ease = UnitCurve.bezier(startControlPoint: CGPoint(x: 0.25, y: 0.1),
                                endControlPoint: CGPoint(x: 0.3, y: 1))

    func body(content: Content) -> some View {
        if reduceMotion {
            content
        } else {
            KeyframeAnimator(initialValue: 1.0, trigger: trigger) { scale in
                content.scaleEffect(scale)
            } keyframes: { _ in
                KeyframeTrack {
                    CubicKeyframe(1.22, duration: 0.168, timingCurve: ease) // 0–28%
                    CubicKeyframe(0.94, duration: 0.144, timingCurve: ease) // 28–52%
                    CubicKeyframe(1.06, duration: 0.120, timingCurve: ease) // 52–72%
                    CubicKeyframe(0.98, duration: 0.096, timingCurve: ease) // 72–88%
                    CubicKeyframe(1.00, duration: 0.072, timingCurve: ease) // 88–100%
                }
            }
        }
    }
}
```

(Requires iOS 17; durations are the CSS percentages of 0.6 s.)

**Artwork response on play/pause:**

```swift
Image(uiImage: artwork)
    .scaleEffect(isPlaying ? 1 : 0.94)
    .animation(Motion.release, value: isPlaying)
```

**Card hover/lift:** on pointer hover set `hovered` state; apply
`.offset(y: hovered ? -3 : 0).animation(Motion.snappy, value: hovered)` on the card and
`.scaleEffect(hovered ? 1.05 : 1).animation(Motion.smooth, value: hovered)` on the cover
image inside `.clipped()`, with the play badge fading in with `Motion.release`.

**Pages, sheets, menus, dialogs, toast:** for a page change use
`.transition(.asymmetric(insertion: .opacity.combined(with: .offset(y: 7)), removal: .opacity))`
with `Motion.smooth`; for sheets, `.transition(.move(edge: .bottom).combined(with: .scale(0.97)).combined(with: .opacity))` with 0.735 s smooth on the transform and
0.26 s fade for opacity (iOS 17 `.transition` cannot use different curves per property;
use two modifiers or `matchedGeometryEffect`/custom `AnimatableModifier`, or accept the
smooth spring for both). For menus/popovers, `scaleEffect(0.96–0.97)` + `opacity` with
`Motion.quick`; for closing, `Motion.easeOut(duration: 0.16)`; dialogs
`scale(0.94) + offset(y: 10)` with `Motion.snappy`; toast slide from `offset(y: 10)` and
`scale(0.96)` to none with `Motion.quick` and a 0.24 s opacity fade.

**Reduce Motion.** Read `@Environment(\.accessibilityReduceMotion) private var reduceMotion`
and switch movement off: no press scale (keep background opacity/colour feedback), no
hover scale, no page/sheet slides, no symbol bounce/replace scale, active lyric line fixed
at 1.05, static ambient cover (no fade). This matches the CSS reduced-motion blocks.

#### Swift code status (motion)

| Swift item | Status | Missing / to check |
|---|---|---|
| `Motion` tokens | Values given; **not compiled** | Check the bounce → damping mapping: bounce 0 → 1.0, 0.15 → 0.85, 0.3 → 0.70, 0.35 → 0.65 (dampingFraction = 1 − bounce). Compare press/release with the CSS `linear()` samples |
| `PressScaleButtonStyle` | Outline; **not compiled** | Uses `animation(_:value:)` around `scaleEffect`; make sure the press spring is used while pressed and the release spring on release (SwiftUI may blend the change; test on device). Provide the per-control scales (0.92 / 0.94 / 0.95 / 0.97 / 0.985) |
| Play/Pause Replace | Outline; **not compiled** | `.contentTransition(.symbolEffect(.replace.downUp))` requires iOS 17 and SF Symbols 5; verify the direction and the fallback for iOS 16. Check that the play glyph has the 1 px translate and the 0.4 → 1 scale behaviour if you need it to be exact |
| Bounce | Two options (native `.symbolEffect(.bounce)` and CSS-keyframe `KeyframeAnimator`) | The `KeyframeAnimator` version needs iOS 17; check `CubicKeyframe(_:duration:timingCurve:)` availability/signature in your SDK, and that the 0.168/0.144/0.120/0.096/0.072 s segments sum to 0.6 s. Decide which confirmation elements use native bounce (recommended) vs the custom keyframe |
| Page / sheet / menu / dialog / toast | Description only | Write transitions: page 735 ms smooth (opacity + 7 px offset), fullscreen 16 px/0.97 + 0.26 s fade, left children staggered 0/45/90/135/180 ms rise-in, popovers `scale(0.97)` + 6 px with quick, menus `scale(0.96)` −4 px, closings 0.16 s ease, dialogs `scale(0.94)` + 10 px with snappy, toast 10 px/0.96 + 0.24 s fade. Pure SwiftUI transitions use one curve for all properties; use custom `AnimatableModifier` if you need separate opacity vs transform durations |
| Hover and artwork response | Partial | Card lift −3 px snappy + cover zoom 1.05 smooth + badge reveal 0.42 s release; playlist card −2 px; artwork scale 0.94 while paused with release spring. Hover only applies on pointer-capable devices |
| Reduced Motion | Described, no code | Gate every movement modifier on `reduceMotion`; keep colour/opacity feedback |

---

## 6. Playback errors and how they are fixed (including AutoMix)

### 6.1 The error paths in this app

There are three layers where playback can fail, and each has a fix.

**A. The stream URL (main process: provider, resolver, proxy).**

- `lib/youtubeProvider.cjs` resolves a `yt:<videoId>` track to a temporary signed audio
  URL through YouTube's InnerTube `player` endpoint, trying four client profiles in order
  (VISIONOS, ANDROID_VR, IOS, WEB_REMIX), refreshing the visitor token on bot checks,
  selecting the best audio-only MP4, and making a small ranged request to prove the URL
  is reachable. It reports each attempt in `error.attempts`.
- `lib/resolver.cjs` tries the provider; if a fallback provider and catalogue match are
  wired (not in the desktop build; the hook exists), it makes exactly **one** fallback hop
  and never loops. Error messages include the track title, the source and the original
  reason.
- `main.js handleResolve`:
  - If the track is already in the media cache (`entry` exists), return the cached stream
    (and `cache.touch`).
  - If the stream was prefetched (`proxyStreams`), reuse it (`cachedProxyStream`, valid
    until 60 s before expiry) and return the local proxy URL
    `${APP_ORIGIN}/stream/<encoded id>`.
  - Otherwise resolve, store in `proxyStreams` with the stream expiry, queue a background
    auto-cache copy (non-blocking; failures only log), and return the proxy URL.
- `serveProxyAudio(request, encodedId)` (stream proxy):
  - Validates the id (`^yt:[A-Za-z0-9_-]{11}$`), forwards the `Range` header, sends a
    Safari User-Agent.
  - Retries up to **2 attempts**: on the second attempt it calls
    `getProxyStream(id, { forceFresh: true })`, which resets the provider's visitor token
    and resolves a fresh URL — this handles signed URLs that expire or are refused at the
    edge.
  - Retries when the upstream request throws, or when the upstream status is 403, 404,
    410, 429, or ≥ 500; otherwise returns the upstream response. (A stale link no longer
    fails the track by itself.)

**B. The audio element / stream loading (renderer).**

- `loadCurrentStream()`: increments `state.resolveSerial` (so stale responses are
  ignored), sets `state.resolving = true`, `state.attemptSerial = serial`,
  `state.player.dataset.state = 'loading'`, and calls `catalog('resolve', { track })`.
  - Rejects missing URLs or `isHLS` streams ("HLS streams are not supported.").
  - Sets `state.currentStream`, clears `resolving`, sets `els.audio.src = stream.url`,
    calls `els.audio.play()` and handles its promise:
    - `AbortError` → ignored (a newer load or pause superseded it);
    - `NotAllowedError` → back to `ready` with status "Press play" (autoplay was blocked);
    - any other error → `handlePlaybackFailure(error, serial)`.
  - Any thrown error (resolve failure) → `state.resolving = false; failPlayback(error)`.
- `handlePlaybackFailure(error, serial)`:
  - Ignore if `serial !== state.resolveSerial` or there is no current track.
  - **Retry once**: if `state.audioRetried` is false, set it true and call
    `loadCurrentStream()` again (a signed URL can expire or fail at the edge).
  - Otherwise `failPlayback(error || new Error('Audio failed to load.'))`.
- `failPlayback(error)`:
  - If the queue has a next item (`queueIndex ≥ 0 && queueIndex < queue.length − 1`) and
    `state.skipStreak < 3`: increment `skipStreak`, show toast
    `Skipped {title} · not playable`, and play the next track (respecting shuffle) with
    `playTrack(next, queue, { autoSkip: true })` so `skipStreak` is not reset. This loops
    through up to three bad tracks in a row.
  - Otherwise set state `error`, status "Could not play", update the toggle label, and
    show the clean error message.
- `playTrack(track, queue, options)`: resets `audioRetried = false`; resets `skipStreak`
  to 0 unless `options.autoSkip`; sets loading state; pauses the old audio, clears its
  `src` and calls `load()`; calls `resetAutomixForTrack(clean)` (aborts any blend and
  resets gain/fade flags); `addRecent`, `recordPlay`, updates the track UI, plays the art
  pop, resets the timeline, syncs rows, renders the queue, and calls `loadCurrentStream()`.
- `onAudioPlay`: clears `skipStreak = 0`. (A successful start resets the bad-track count.)
- `onAudioError`: ignored if no track, while `resolving`, or with no `src`; ignores
  `MEDIA_ERR_ABORTED` (code 1); otherwise `handlePlaybackFailure(new Error('Audio failed
  to load.'), state.attemptSerial)`.
- `togglePlay` when paused/ready: if there is no `src`, `loadCurrentStream()`; if ended,
  seek to 0; then play and handle the same `AbortError`/`NotAllowedError`/failure cases.
  When in `error` or `idle`, `audioRetried = false` and `loadCurrentStream()` gets a new
  stream.
- The spare AutoMix deck has its events ignored until it is promoted (`activeOnly` checks
  `event.target === els.audio`; `bindAudioElement` binds once with
  `dataset.liltBound = '1'`).

**C. AutoMix blend failures.**

- **Incoming deck cannot load** (`error` event on the spare element) or its `play()`
  rejects, or required parts are missing (`ctx`, element, `src`, `recA`, `recB`):
  `blendFailed(blend)`:
  - Ignores a stale blend (`am.blend !== blend`), calls `abortBlend(true)` (pauses and
    clears the spare deck, resets its deck, restores the active deck's filters/bands and
    gain over 0.15 s).
  - Then, if the current track is still playing (not paused), not sleep-`track`, not
    repeat `one`, and more than 0.9 s remains, it sets `fadeOutFor = track.id` and ramps
    the gain to 0 over `max(0.4, remaining − 0.25)` s — i.e. it falls back to the plain
    end-of-track fade. When the track then ends, `onAudioEnded` moves to the next track
    through the normal path, so the music still continues.
- **Armed blend never starts in time** (`current ≥ mixStart + 0.5` and not started):
  `automixTick` calls `abortBlend()` (plain fade takes over).
- **User actions during a blend:** a seek (`seekToRatio`), previous-track restart
  (`playPrevious` when currentTime > 3 or no queue), lyric line click, or track change
  aborts the blend cleanly (`abortBlend()`; track change uses
  `resetAutomixForTrack`).
- **Pause during a blend:** the incoming deck pauses with the main one; resume
  re-starts it (or, if the blend was armed but not started, starts it at the right time
  via `pendingStart`).
- **Track ends while a started blend exists:** `onAudioEnded` calls `finishBlend()` to
  complete the promotion.
- **Automation errors:** all gain/filter scheduling is wrapped in try/catch so a failed
  automation cannot stop the deck swap; the swap still happens and the deck is reset to
  the incoming track's target gain.
- **AutoMix switched off mid-blend:** `abortBlend(false)` then `applyMixGain(1, 0.2)`;
  fade flags cleared; toast "AutoMix off".
- **After a successful blend**, `finishBlend` resets `audioRetried`, `skipStreak`, and
  `resolving`, records the play, adds the track to recent, and updates UI/queue/timeline.
- **User seeks back after a plain fade started** (`remaining > 3.6 s`): the fade is
  cancelled and the gain ramps back over 0.4 s.
- **No analysis / no valid plan / incoming track too short:** no blend is armed; the
  plain fade handles the transition.

Historical note (the earlier fix, `renderer.js` 4075–4157; verified at the time by
playing four For you songs in a row and by blocking one track on purpose): before this,
one refused stream URL caused "502" errors. The fixes were the one-time fresh stream
retry (`handlePlaybackFailure`) and the auto-skip (`failPlayback`, up to three in a row).
The dual-deck AutoMix engine was built on top of those and added `blendFailed` and the
abort/pause/resume rules above so a bad incoming deck can never stop the music.

### 6.2 Flow summary

```
User taps a track
  └─ playTrack(): loading state, reset audio, reset AutoMix, UI, loadCurrentStream()
        └─ resolve stream (cache → prefetched → provider → proxy URL)
              └─ audio.play()
                    ├─ AbortError        → ignore (superseded)
                    ├─ NotAllowedError   → state ready, "Press play"
                    └─ other / load error
                          └─ handlePlaybackFailure: retry ONCE with a fresh stream
                                └─ still failing → failPlayback
                                      ├─ next exists and skipStreak < 3 → "Skipped X · not playable", play next (autoSkip)
                                      └─ else → state error, "Could not play", toast

Track ends (no blend)
  ├─ sleep track → stop
  ├─ repeat one → restart
  ├─ shuffle/next/repeat all → playTrack(next)
  └─ end of queue → loadRadioNext(true): append radio tracks, play next; else stop cleanly

During a blend
  ├─ spare load/play error → blendFailed: abort blend, plain end-of-track fade, next still plays
  ├─ seek / prev restart / lyric seek / track change → abortBlend
  ├─ pause/resume → pause/resume incoming deck
  └─ main audio ends while started → finishBlend (promote deck B)
```

### 6.3 Swift port

**State machine** (`PlaybackController`, `@MainActor ObservableObject`):

```swift
enum PlaybackState: Equatable { case idle, loading, playing, paused, ready, error(String) }

@MainActor
final class PlaybackController: ObservableObject {
    @Published private(set) var state: PlaybackState = .idle
    @Published private(set) var currentTrack: Track?
    @Published private(set) var queue: [Track] = []
    private(set) var queueIndex = -1
    @Published private(set) var currentTime: Double = 0
    @Published private(set) var duration: Double = 0

    private var resolveSerial = 0
    private var attemptSerial = 0
    private var resolving = false
    private var audioRetried = false
    private var skipStreak = 0
    private let catalog: MusicCatalog        // resolves stream URLs
    private let engine: AudioEngine          // AVAudioEngine wrapper
    private let library: Library

    /// Exact port of handlePlaybackFailure + failPlayback.
    func handlePlaybackFailure(_ error: Error, serial: Int) async {
        guard serial == resolveSerial, currentTrack != nil else { return }
        if !audioRetried {
            audioRetried = true
            await loadCurrentStream()        // one fresh resolve
            return
        }
        failPlayback(error)
    }

    func failPlayback(_ error: Error) {
        guard let track = currentTrack else { return }
        let hasNext = queueIndex >= 0 && queueIndex < queue.count - 1
        if hasNext && skipStreak < 3 {
            skipStreak += 1
            showToast("Skipped \(track.title) · not playable")
            let nextIndex = shuffleEnabled ? pickShuffledIndex() : queueIndex + 1
            playTrack(queue[nextIndex], queue: queue, autoSkip: true)
            return
        }
        state = .error(error.localizedDescription)
        showToast("Could not play")
    }

    /// Exact port of loadCurrentStream().
    func loadCurrentStream() async {
        guard let track = currentTrack else { return }
        resolveSerial += 1
        let serial = resolveSerial
        resolving = true
        attemptSerial = serial
        state = .loading
        do {
            let stream = try await catalog.resolve(track: track)   // cache → prefetched → backend
            guard serial == resolveSerial else { return }
            resolving = false
            try await engine.loadAndPlay(url: stream.url, rate: 1.0, startAt: 0)
            // engine errors are routed back:
            // catch -> handlePlaybackFailure(error, serial: serial)
        } catch {
            guard serial == resolveSerial else { return }
            resolving = false
            failPlayback(error)
        }
    }

    func playTrack(_ track: Track, queue: [Track], autoSkip: Bool = false) {
        self.queue = queue
        queueIndex = queue.firstIndex(where: { $0.id == track.id }) ?? 0
        currentTrack = queue[queueIndex]
        audioRetried = false
        if !autoSkip { skipStreak = 0 }
        resolving = true
        state = .loading
        engine.stopAll()
        automix.reset()
        library.addRecent(currentTrack!)
        library.recordPlay(currentTrack!)
        Task { await loadCurrentStream() }
    }

    func togglePlay() {
        switch state {
        case .loading: return
        case .playing: engine.pause(); autopilot.pauseIncomingDeck(); state = .paused
        case .paused, .ready:
            do { try engine.resume(); autopilot.resumeIncomingDeck(); state = .playing }
            catch { Task { await handlePlaybackFailure(error, serial: attemptSerial) } }
        case .error, .idle:
            audioRetried = false
            Task { await loadCurrentStream() }
        }
    }
}
```

**AutoMix failure fallback** (inside the controller/engine):

```swift
/// The incoming deck could not start: stop it and fall back to the plain end-of-track fade.
func blendFailed() {
    abortBlend(restoreGain: true)
    guard let track = currentTrack, engine.isPlaying else { return }
    if sleepMode == .track || repeatMode == .one { return }
    let remaining = duration - engine.currentTime
    if remaining > 0.9 && fadeOutTrackID != track.id {
        fadeOutTrackID = track.id
        engine.rampDeckGain(to: 0, over: max(0.4, remaining - 0.25))
    }
}
```

- Route every spare-deck failure (download/decode error, play failure, missing buffers)
  to `blendFailed()`. Route the main engine's load/play errors to
  `handlePlaybackFailure`. Ignore "aborted"/cancelled errors, as the JS ignores
  `AbortError` and `MEDIA_ERR_ABORTED`.
- For `NotAllowedError`: on iOS this corresponds to an audio session that could not start
  (for example after an interruption). Set state `ready`, show "Press play", and retry on
  the next user tap.
- **iOS-specific error handling to add** (not in the web app):
  - `AVAudioSession.interruptionNotification`: on `.began`, pause both decks and
    remember whether the app was playing; on `.ended` with
    `.shouldResume`, call `togglePlay()`/resume (this mirrors pause-during-blend rules).
  - `AVAudioSession.routeChangeNotification` (`.oldDeviceUnavailable`, e.g. headphones
    unplugged): pause. `AVAudioSession.mediaServicesWereResetNotification`: rebuild the
    engine and resume from the saved position.
  - `AVPlayerItem`/`AVAudioFile`/download failures: use the same one-retry rule
    (`audioRetried`), then `failPlayback` → skip up to 3.
  - Network loss during a stream download: the background URLSession can resume; if it
    fails, treat it as a load failure (retry once, then skip).
- **Stream retries.** On the server, keep the proxy logic (range forward, 2 attempts with
  a fresh resolve and visitor reset on 403/404/410/429/5xx). If iOS downloads audio
  directly, use `URLSession` with `Range` headers and a retry-once policy with a fresh
  resolve. (The raw extraction stays on the server, for legal and practical reasons.)

#### Swift code status (playback errors)

| Swift item | Status | Missing / to check |
|---|---|---|
| `PlaybackController` outline (6.3) | **Abridged and not compiled** | Helper names in the snippet are placeholders (`shuffleEnabled`, `pickShuffledIndex`, `showToast`, `autopilot`, `automix`). Write the full class: queue, `queueIndex`, shuffle/repeat/sleep state, `playerDuration`, `currentTime`, `audioRetried`, `skipStreak`, `resolveSerial`/`attemptSerial` and every guard from sections 6.1 B |
| `handlePlaybackFailure` / `failPlayback` rules | The exact rules are specified; the Swift is a sketch | Check: stale-serial guard; retry exactly once (`audioRetried`); skip only when a next item exists and `skipStreak < 3`; `skipStreak` increments on skip, is not reset by `autoSkip`, resets when a track starts playing and after a blend finishes; toast texts `Skipped {title} · not playable` and `Could not play` must use the clean error text |
| `AudioEngine` interface | **Missing** | Define load/play/pause/resume/seek/stop, deck gain ramps, blend arm/start/finish/abort, spare deck state, content time, error callback, `isPlaying`. Route its load/play errors into `handlePlaybackFailure` and spare-deck errors into `blendFailed` |
| `blendFailed` | Outline; **not compiled** | Match: stale-blend guard; `abortBlend(restoreGain: true)`; then plain fade only when a track exists, the active deck plays, sleep ≠ track, repeat ≠ one, remaining > 0.9 s and `fadeOutFor` differs; fade time `max(0.4, remaining − 0.25)` |
| Stream retry rules | Described, no Swift | Server proxy: 2 attempts, fresh resolve + visitor reset on attempt 2; retry on thrown errors and status 403/404/410/429/≥500; forward `Range`; validate `id` pattern. Client: retry once with a fresh resolve URL; ignore `AbortError`; `NotAllowedError` → `ready` + `Press play` |
| iOS audio-session handling | Described, **no code** | Implement interruption began/ended (resume only when `shouldResume`), route change (`.oldDeviceUnavailable` → pause), media services reset (rebuild engine), and Now Playing / remote commands. Test with phone calls/Siri/headphone unplug |
| Radio at end of queue | Described, **no Swift** | Implement `loadRadioNext(true)` with the exact semantics of section 3.4, including `finishRadioWithoutNext` |

---

## 7. iOS project plan

### 7.1 Suggested file layout

```
Lilt/
  App/LiltApp.swift                 @main, AVAudioSession setup, Now Playing
  Models/Track.swift                Track, PlayEntry, Playlist, LibraryStore
  Data/Library.swift                JSON persistence (saved, recent, plays, playlists, autoMix)
  Data/MusicCatalog.swift           protocol + BackendCatalog (URLSession) or MusicKitCatalog
  Data/LyricsService.swift          LRCLIB client + LRC/Lyricsfile parsers (port of lib/lyricsService.cjs)
  Audio/AudioEngine.swift           AVAudioEngine wrapper, source node, ring buffers, biquads
  Audio/Automix.swift               pure analysis + planner (port of automix.js)
  Audio/AutomixEngine.swift         decks, blend curves, loudness, fade-in/out, arm/tick
  Audio/PlaybackController.swift    state machine, retry/skip/blend-failed policies
  Features/Player/DockPlayerView.swift
  Features/Player/FullscreenPlayerView.swift
  Features/Lyrics/LyricsCore.swift  plan, follower, glide, pop (port of renderer.js lyrics)
  Features/Lyrics/LyricsView.swift  scroll view + display link + styling
  Features/ForYou/Recommender.swift
  Features/ForYou/ForYouView.swift
  Design/Motion.swift               springs, ButtonStyle, symbol effects, KeyframeAnimator
  Design/AmbientBackground.swift    blurred cover, shade, materials
  Design/Glass.swift                materials helpers, reduced-transparency support
```

### 7.2 Web-to-Swift mapping table

| Web / Electron | iOS Swift |
|---|---|
| `localStorage` | JSON file in Application Support, or SwiftData |
| `catalog(...)` IPC / `fetch` | `URLSession` async/await to your backend; MusicKit if you choose Apple Music |
| `<audio>` + Web Audio `AudioContext` | `AVAudioEngine` + `AVAudioSourceNode` (exact) or `AVAudioPlayerNode` + `AVAudioUnitEQ`/`Varispeed` (approximate) |
| `OfflineAudioContext.decodeAudioData` | `AVAssetReader` (LPCM, 22.05 kHz mono Float32) or `AVAudioFile` + `AVAudioConverter` |
| `element.playbackRate` | resample the read index (varispeed) or `AVAudioUnitVarispeed` |
| `createBiquadFilter` | Swift `Biquad` struct (RBJ cookbook) or `AVAudioUnitEQ` |
| `AudioParam` automation | sample-clock control in the render block or `CADisplayLink` ramp with the same formulas |
| `requestAnimationFrame` loop | `CADisplayLink` (UIKit) or `TimelineView(.animation)` (SwiftUI) |
| CSS `backdrop-filter` glass | `.ultraThinMaterial` / `.regularMaterial` (SwiftUI) or `UIVisualEffectView` |
| CSS `filter: blur(48px) saturate(1.3) scale(1.3)` | pre-blurred `CIImage` (`CIGaussianBlur` + `CIColorControls` saturation), `scaleEffect(1.3)` |
| CSS transitions / keyframes | `.animation(.spring(...), value:)`, `KeyframeAnimator`, `UnitCurve` |
| SF Symbols via SVG sprite | SF Symbols via `Image(systemName:)` + `.symbolEffect` / `.contentTransition` |
| Reduced motion media query | `@Environment(\.accessibilityReduceMotion)` / `UIAccessibility.isReduceMotionEnabled` |
| Reduced transparency media query | `UIAccessibility.isReduceTransparencyEnabled` |

### 7.3 What cannot be ported as-is

- **YouTube stream extraction and InnerTube calls.** `lib/youtubeProvider.cjs` and
  `lib/youtubeCatalog.cjs` call YouTube Music endpoints directly. That is not suitable
  for an iOS App Store app (terms of service, signing, legal reasons, account risk). Move
  that logic to a server you control and give the iOS app clean endpoints (`/search`,
  `/radio`, `/resolve`, `/cover`, `/lyrics`), or use a licensed catalogue (MusicKit /
  Apple Music, or your own library). The *AutoMix*, *recommendation scoring*, *background*,
  *lyrics* and *motion* logic are independent of that source and port directly.
- **Electron APIs** (`BrowserWindow`, `protocol.handle`, `ipcMain`, `contextBridge`,
  `app.getPath`). Replace with URLSession, background URLSession downloads, and files in
  Application Support/Caches.
- **Transparent frameless window.** iOS has no transparent desktop-window concept; the
  app surface is full-screen with the ambient background.
- **The HTML/CSS DOM.** Everything visual is rebuilt in SwiftUI/UIKit, keeping the same
  constants.

### 7.4 Performance rules carried over

1. Pre-blur the cover once and cache it; do not live-blur a full-screen image every frame.
2. Animate only transform/scale/offset/opacity. Do not animate blur, filters, or layout
   (progress bars should scale, not change width, inside glass surfaces).
3. Avoid nested blur/material layers (the dock heart's extra blur in the web app is not
   needed).
4. Keep loops short-lived: the lyrics display link, the AutoMix tick and progress updates
   should only run while something is moving/playing; pause them in background (iOS also
   suspends the app, but the audio session keeps playing in the background).
5. Keep a single `CADisplayLink`/timer for the player tick; do the analysis off the main
   thread (`Task.detached` or a background queue) because the onset envelope over a full
   track is CPU work (the JS analysis decoded and fitted in about 0.3 s for a full track
   on a desktop CPU; on an iPhone run it in the background and cache the result).

### 7.5 What has and has not been verified

- Verified in the desktop app earlier: the AutoMix analysis against synthetic click
  tracks (87–174 BPM), live blends on two real tracks (123.48 BPM and 122.88 BPM, clean
  deck swap), pause/resume in a blend, seek-back cancelling a blend, and the
  stream-retry/auto-skip fix (four For you tracks in a row, and one blocked track skipped
  on purpose). The bass-swap/high-note-fade change was built and packaged but not listened
  to by ear.
- Not verified: the Swift code in this guide has not been compiled or run (no Swift
  toolchain in this workspace), and the audio has never been judged by ear. Build the
  pure `Automix` and `LyricsCore` first and test them against the same synthetic inputs as
  the JS unit checks.
