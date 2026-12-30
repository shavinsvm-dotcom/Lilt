# Backup: before the motion cleanup (December 20, 2026)

This folder holds the project files from before the decorative animations were
removed. The app looked like this right after the extra "Apple-style motion"
batch was removed.

## How to restore this version

Run this from the project folder:

    bash backup/before-animation-cleanup/restore.sh

Then run `npm run dist` to build a new installer.

Note: `backup/before-pro-motion/` holds the newer, calm (static) version.
