# Theme Studio

Restyle the Spotify desktop app on Windows: pick a **template**, a **single colour**, or **your own photo**, and the whole Spotify
interface changes to match. Text stays readable no matter what you pick. With a photo, Spotify can also show it as a blurred wallpaper.

> **Status (2026-12-10): planning and environment setup done, implementation not started.**
> Next: Phase A (Claude Opus). See [`HANDOFF.md`](HANDOFF.md).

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
| [`intents/`](intents/README.md) | AI-DLC work board: intents → units → bolts |
| [`owner-log/`](owner-log/README.md) | The owner's ideas, preferences and decisions, session by session |

Commands (after Phase A scaffolds the app): `npm install` · `npm run dev` · `npm run check` · `npm run build`

## Licence
Personal project, all rights reserved. Not affiliated with Spotify.
