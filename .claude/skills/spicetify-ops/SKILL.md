---
name: spicetify-ops
description: Safe procedures for touching the owner's real Spotify through Spicetify in the Theme Studio project - installing Spicetify, backup, applying test or generated themes, restoring, diagnosing failures. Use before running ANY spicetify command or anything that restarts Spotify.
---

# Spicetify operations (the owner's real Spotify is production)

The owner uses this Spotify daily. Leaving it broken or unthemed-and-stuck is the worst outcome in this project.

## Before the first apply in a session
1. Check the environment:
   ```powershell
   Test-Path "$env:APPDATA\Spotify\Spotify.exe"     # must be True (desktop build)
   Get-AppxPackage *Spotify*                       # must be empty (no Store build)
   spicetify -v                                    # prints a version
   ```
   If the Store build is present: stop and ask the owner to follow `docs/how-to/switch-to-desktop-spotify.md`. **Never uninstall apps yourself.**
2. **Tell the owner** that Spotify is about to restart and the music will stop, unless they've already said to go ahead this session.
   Ask with AskUserQuestion. Don't apply in the middle of their listening without asking.

## Installing Spicetify (I-001 U-02 only)
- Needs the owner's explicit OK, because it downloads and runs the official installer. Show them the command first:
  ```powershell
  iwr -useb https://raw.githubusercontent.com/spicetify/cli/main/install.ps1 | iex
  ```
  Check the URL against spicetify.app's docs at that moment; don't trust this file blindly.
- The installer ends with a Marketplace prompt that **defaults to Yes** when nobody answers. Don't run it unattended: run its same steps directly
  (download `spicetify-<ver>-windows-x64.zip` from the GitHub release, unpack to `%LOCALAPPDATA%\spicetify`, add that folder to the user PATH). Done this way on 2026-12-10.
- Then: close Spotify → `spicetify backup apply`. Record the version in `docs/reference/environment.md`.

## Applying our theme
- Files go to `%APPDATA%\spicetify\Themes\ThemeStudio\` (`color.ini`, `user.css`). Verify the real path with `spicetify path userdata` (or `spicetify -c`) the first time.
- `spicetify config current_theme ThemeStudio color_scheme <id>` → `spicetify apply`.
- After applying, the theme has to be checked. **Claude's screen tools can't see Spotify (policy block, no override)**, and getting around that
  (capture scripts, Spotify remote debugging) is forbidden. Ask the owner to paste screenshots into the chat (Win + Shift + S, or Win + PrintScreen).
- Remember: on Spotify 1.3.x `color.ini` alone recolours almost nothing; the generated `user.css` must contain the token bridge (`docs/explanation/spike-findings.md`).

## When it goes wrong
| Symptom | Action |
|---|---|
| "Spotify version not supported" | `spicetify upgrade`, then `spicetify backup apply` |
| Spotify opens blank or crashes | `spicetify restore`. If still broken, ask the owner to reinstall from spotify.com |
| Changes don't show | Spotify was still running, or the Store build is present → re-check step 1 |
| Anything else after 2 attempts | Stop. `spicetify restore`. Escalate with `ask-the-human`, including the exact error text |

## Never
- Read settings with `spicetify config <key> <key>`: with two words `config` **sets** the first key to the second word (2026-12-11 this
  set `current_theme` to "color_scheme"; put back at once, never applied). To read, open `%APPDATA%\spicetify\config-xpui.ini`
  (`Select-String`), or ask for one key at a time (`spicetify config current_theme`).
- Edit files under `%APPDATA%\Spotify\` directly (ADR-0001).
- Leave a session with Spotify in a broken state. Before ending, either a working theme is applied or `spicetify restore` has been run.
- Enable Spicetify custom apps, or any extension other than Theme Studio's own button (`theme-studio-button.js`, ADR-0025; the
  owner asked for it on 2026-12-12). Remove it with `spicetify config extensions theme-studio-button.js-`, then `spicetify apply`.
