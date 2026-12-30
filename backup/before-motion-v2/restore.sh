#!/usr/bin/env bash
# Put the files from before the second Apple motion pass back into the project.
# This returns Lilt to the first Apple motion layer (springs for pages, sheets,
# popovers, capsule, equalizer, toasts, presses).
# Run from the project folder:  bash backup/before-motion-v2/restore.sh
set -e
here="$(cd "$(dirname "$0")" && pwd)"
root="$(cd "$here/../.." && pwd)"
for f in styles.css renderer.js index.html main.js automix.js preload.js; do
  cp "$here/$f" "$root/$f"
done
echo "Restored the first Apple motion layer (before the button/symbol pass)."
echo "Run 'npm run dist' to build a new installer."
