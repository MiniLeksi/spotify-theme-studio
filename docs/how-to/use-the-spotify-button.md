# Open Morphfy JS Atelier from inside Spotify

*How-to · a task.*

## Add the button
1. Install Morphfy JS Atelier (see [install and update](release-and-update.md)). The development copy cannot add the button.
2. Open **Settings** (the gear) and find **Button in Spotify**.
3. Press **Add the button**. Spotify restarts, so your music stops for a moment.

A small painter's palette appears at the top of Spotify. Press it and Morphfy JS Atelier opens, or comes to the front if it is already open.

## What runs in the background
A tiny helper (Morphfy JS Atelier's own program, waiting with no window) starts with Windows and does nothing until you press the button.
In Task Manager it shows as a second, very small `theme-studio.exe`.

## Remove it
Press **Remove the button** in the same place. The button leaves Spotify, the helper stops and no longer starts with Windows.

Remove the button before uninstalling Morphfy JS Atelier; otherwise it stays in Spotify with nothing to answer it.

## If it does not answer
- Spotify says "Morphfy JS Atelier did not answer": open Morphfy JS Atelier once (that starts the helper), then press the button again.
- The button is gone after **Restore original Spotify** or a Spotify update: it comes back the next time you apply a design.
