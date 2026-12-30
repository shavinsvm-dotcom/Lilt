#!/usr/bin/env bash
# Put the files from before the Apple motion layer back into the project.
# This returns Lilt to the calm, static version (no extra motion).
# Run from the project folder:  bash backup/before-pro-motion/restore.sh
set -e
here="$(cd "$(dirname "$0")" && pwd)"
root="$(cd "$here/../.." && pwd)"
for f in styles.css renderer.js index.html main.js automix.js preload.js; do
  cp "$here/$f" "$root/$f"
done
echo "Restored the calm version (before the Apple motion layer)."
echo "Run 'npm run dist' to build a new installer."
