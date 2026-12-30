# Backup: before Apple motion layer II (button and symbol pass)

These files are from the calm "first Apple motion layer" version, before the
second pass that adds:

- Press physics: tight press spring (160 ms, no bounce) and elastic release
  spring (612 ms, 6.8% overshoot), with press depth by control size.
- Hover motion: icon and play-button growth, card lift with cover zoom and
  Play-button reveal, shelf Play reveal, window glyph growth.
- SF Symbols Replace (Down-Up) for Play / Pause and the loading spinner.
- SF Symbols Bounce confirmation on saved, downloaded, queued, AutoMix,
  shuffle and repeat icons.
- Apple Music artwork response: cover settles to 0.94 while paused and
  springs back to 1 when playing.
- apple.com movement curve mapped onto `--apple-ease` for old transitions.

To return to the previous version, run from the project folder:

    bash backup/before-motion-v2/restore.sh

Then run `npm run dist` to build a new installer.
To keep this version but remove only the new pass, delete the CSS section
"Apple motion layer II" in `styles.css`, and revert the small JS changes
(`pulseIcon`, bounce hooks in `syncSaveButtons`, `downloadTrack` and the
queue-add click handler, removed `pop` click listener).
