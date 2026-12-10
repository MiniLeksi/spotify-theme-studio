# Theme Studio

*EI TUK DOBAVI LOGO NA PROGRAMATA DA E PO KRASIVO*

A design control panel for the Spotify desktop app on Windows. Start from a **template**, a **single colour**, or **your own photo**,
then restyle any part you like: fonts and text sizes, colours, corner roundness and spacing, icons and the logo. Text stays readable no matter
what you pick. With a photo, Spotify can also show it as a blurred, filtered wallpaper.

> **Status (2026-12-10): Phase A in progress.** Spotify recolouring and wallpaper proven on the owner's PC (M0 done); the scope grew into a
> design control panel ([ADR-0014](docs/adr/0014-design-control-panel.md)). Design prototypes are next. See [`HANDOFF.md`](HANDOFF.md).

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
