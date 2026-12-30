#!/usr/bin/env bash
# Put styles.css from before the dock button restyle back into the project.
# Run from the project folder:  bash backup/before-dock-buttons/restore.sh
set -e
here="$(cd "$(dirname "$0")" && pwd)"
root="$(cd "$here/../.." && pwd)"
cp "$here/styles.css" "$root/styles.css"
echo "Restored styles.css from before the dock button restyle."
echo "Run 'npm run dist' to build a new installer."
