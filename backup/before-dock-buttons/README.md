# Backup: before the dock buttons matched the fullscreen player

`styles.css` here is from before the bottom player bar was restyled to use
the fullscreen player's button set:

- prev / next: 36 px, 10 px corners, 22 px glyph, 86% white
- play / pause: 46 px circle with a plain white 30 px glyph (no white disc)
- AutoMix: fullscreen shuffle / repeat toggle style
- mute: fullscreen volume button; volume rail 4 px with a 12 px thumb
- favorite, expand, download: fullscreen save and notch button style

Only `styles.css` changed. All new rules are in the last section of that
file, "Dock player: the same buttons as the fullscreen player".

To return to the previous look, run from the project folder:

    bash backup/before-dock-buttons/restore.sh

Then run `npm run dist` to build a new installer.
