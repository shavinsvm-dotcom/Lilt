# Lilt for iOS

A native SwiftUI version of the Lilt music player. Same look and flow as the
desktop app: frosted black shell, dark blurred-cover background, plain-frost
glass, SF Symbols, neutral white accent, and the spring motion from the desktop
motion layer. Written with the SwiftUI Pro agent skill
(https://github.com/twostraws/SwiftUI-Agent-Skill).

## What the app does

- **Library** — saved songs and recently played songs, stored as JSON in
  Application Support.
- **For you** — shelves built from your saved songs, playlists, plays and recent
  tracks. Port of `buildSeeds()` and `loadForYou()`: 3 seeds (one per artist),
  12 fresh picks per seed, a round-robin "Made for you" mix of 18.
- **Search** — song search with recent searches.
- **Playlists** — make, fill and delete playlists.
- **Player** — mini player above the dock and a fullscreen player with artwork,
  progress scrubber, shuffle, repeat (off / all / one), queue sheet, lock screen
  controls and background audio.
- **Lyrics** — LRCLIB lookup (`/api/get`, then `/api/search`) with the desktop
  app's acceptance and scoring rules. Line-synced lyrics auto-scroll and centre
  the active line; tap a line to seek; ±0.1 s timing offset; plain lyrics as a
  fallback.
- **Queue** — add to queue, play next, remove, clear. At the end of the queue
  the player asks the catalogue for more songs ("radio"), and stops with
  "Queue is empty." when nothing new is found. Unplayable tracks retry once,
  then skip (up to three in a row).
- **AutoMix** — `Audio/Automix.swift` is the pure analysis and blend planner
  (port of `automix.js`), with unit tests. The two-deck playback engine is not
  ported yet, so AutoMix does not change playback on iOS.

## Differences from the desktop app

- **Catalogue:** the desktop app uses YouTube Music through Electron. The iOS
  app uses the public iTunes Search API instead (no key). Songs play as
  30-second previews. "Radio" is a search for more songs by the seed artist.
- **Lyrics:** line-synced LRC and plain text are supported. Word-level
  (lyricsfile) timing is not ported.
- **Motion:** lyric lines scroll with a spring to the centre. The desktop's
  per-line glide offsets and fling physics are not ported.
- No downloads, cache page, sleep timer or desktop window controls.

## Build

Needs macOS with Xcode 16 or later and XcodeGen
(https://github.com/yonaskolb/XcodeGen).

```bash
cd ios
xcodegen generate
open Lilt.xcodeproj
```

Command line:

```bash
xcodegen generate
xcodebuild test -project Lilt.xcodeproj -scheme Lilt \
  -destination 'platform=iOS Simulator,name=iPhone 16' CODE_SIGNING_ALLOWED=NO
```

For a real device, open the project in Xcode and pick your team under Signing.
The bundle id is `com.lilt.ios`; change it to your own.

## Continuous integration

`.github/workflows/ios.yml` runs on every push to `main` and on pull requests
that touch `ios/`:

1. Installs XcodeGen, generates `Lilt.xcodeproj`.
2. Picks an iPhone simulator and runs the unit tests (`LiltTests`).
3. Builds the app unsigned for the iOS device SDK.
4. Uploads the simulator `.app` as the `Lilt-ios-simulator` artifact.

## Layout

```
ios/Lilt/
  App/                 LiltApp, RootView
  Models/              Track, Playlist, PlayEntry, LibraryStore, AppTab
  Data/                Library, MusicCatalog, ITunesCatalog, Recommender,
                       SearchModel, LRCParser, LyricsService, LyricsLoader
  Audio/               PlaybackController, Automix, PlaybackState, RepeatMode
  Design/              Theme, Motion, AmbientBackground, GlassPanel, CoverImage,
                       PressScaleButtonStyle, ToastCenter, ToastView
  Navigation/          AppNavigation, BottomDock
  Features/            Library, ForYou, Search, Playlists, Player, Lyrics, Shared
  Resources/           Assets.xcassets (app icon, accent colour)
ios/LiltTests/         LRCParser, Recommender, Automix, Queue tests
ios/project.yml        XcodeGen project definition
```
