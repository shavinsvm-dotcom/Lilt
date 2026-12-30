# Backup: before the Apple motion layer (December 20, 2026)

This folder holds the project files from the calm, static version, before the
Apple motion layer was added.

## How to undo the motion layer

Option 1 (fast): run this from the project folder:

    bash backup/before-pro-motion/restore.sh

Option 2 (only the styles): open `styles.css` and delete the last section,
which starts with the comment `Apple motion layer`.

Option 3 (newer backup): `backup/before-animation-cleanup/` holds the version
from before the motion cleanup, with the old decorative animations.

After a restore, run `npm run dist` to build a new installer.
