# Theme Studio

*logo.png*

A design control panel for the Spotify desktop app on Windows. Start from a **template**, a **single colour**, or (coming) **your own photo**,
then restyle any part you like: fonts and text sizes, colours, corner roundness and spacing, icons and the logo. Text stays readable no matter
what you pick. With a photo, Spotify can also show it as a blurred, filtered wallpaper.

> **Status (2026-12-11): `v0.2.0` released (M2), M3 built.** Pick a template, one colour or restyle single parts (fonts, sizes, colours, shapes, with an optional
> "force" to beat Spotify's own styling), mix templates, save your own designs, preview them next to the original and Apply: real Spotify restarts in your design,
> readable everywhere. The app has a Home page, five app themes, its own title bar and a few surprises. Still to come: favourites, photos with wallpaper (M4),
> icons and logo (M5) and the safety net with the finished installer (M6, `v1.0.0`). What is left, in order: [`HANDOFF.md`](HANDOFF.md).

## How it works
Theme Studio turns your choice into a colour scheme, checks every text/background pair for readability, previews it on a
Spotify look-alike, and applies it through [Spicetify](https://spicetify.app), the open-source tool that safely patches Spotify.
One click restores the original Spotify.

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
