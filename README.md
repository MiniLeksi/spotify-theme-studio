<h1 align="center"><img src="assets/logo.png" width="560" alt="Morphfy JS Atelier"></h1>

A design control panel for the Spotify desktop app on Windows. Start from a **template**, a **single colour**, or (coming) **your own photo**,
then restyle any part you like: fonts and text sizes, colours, corner roundness and spacing, icons and the logo. Text stays readable no matter
what you pick. With a photo, Spotify can also show it as a blurred, filtered wallpaper.

> **Status (2026-12-12): v1.0.0 released.** Start from a template, one colour or a photo, restyle single parts, icons, menus, buttons and gradients,
> see it in a live preview and press Apply: real Spotify restarts in your design. Restore brings back the original look. The app installs from the
> [Releases page](https://github.com/MiniLeksi/spotify-theme-studio/releases) and updates itself with one click. Open reports: [`HANDOFF.md`](HANDOFF.md).

## How it works
Morphfy JS Atelier turns your choice into a colour scheme, checks every text/background pair for readability, previews it on a
Spotify look-alike, and applies it through [Spicetify](https://spicetify.app), the open-source tool that safely patches Spotify.
One click restores the original Spotify.

## Install
Download the newest `setup.exe` from the [latest release](https://github.com/MiniLeksi/spotify-theme-studio/releases/latest) and run it ([details](docs/how-to/release-and-update.md)).
After that the app offers every new version itself: one click on **Update now**.

## Requirements
- Windows 10/11
- **Spotify from spotify.com.** The Microsoft Store version can't be themed ([how to switch](docs/how-to/switch-to-desktop-spotify.md))
- Spicetify (the app tells you how to install it)

## For developers / AI sessions
| Read | For |
|---|---|
| [`HANDOFF.md`](HANDOFF.md) | Where things stand and what to do next |
| [`CLAUDE.md`](CLAUDE.md) | All rules (canonical) · [`AGENTS.md`](AGENTS.md) short version |
| [`docs/`](docs/README.md) | Diátaxis docs: tutorials, how-to, reference, explanation · [ADRs](docs/adr/README.md) |
| [`intents/`](intents/README.md) | AI-DLC work board: intents → units → bolts (finished ones start with `done: true`) |
| [`owner-log/`](owner-log/README.md) | The owner's ideas, preferences and decisions, session by session |

Commands: `npm install` · `npm run dev` · `npm run check` · `npm run test:all` · `npm run build` (all of them: [`docs/reference/commands.md`](docs/reference/commands.md))

## Licence
Personal project, all rights reserved. Not affiliated with Spotify.
