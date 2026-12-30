#!/usr/bin/env bash
# Put the files from before the motion cleanup back into the project.
# Run from the project folder:  bash backup/before-animation-cleanup/restore.sh
set -e
here="$(cd "$(dirname "$0")" && pwd)"
root="$(cd "$here/../.." && pwd)"
for f in styles.css renderer.js index.html main.js automix.js preload.js; do
  cp "$here/$f" "$root/$f"
done
echo "Restored the files from before the motion cleanup."
echo "Run 'npm run dist' to build a new installer."
