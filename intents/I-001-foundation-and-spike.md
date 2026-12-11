---
done: true
---
# I-001: Prove Spotify can be recoloured on this PC

- Status: done
- Milestone: M0 · Phase: A (Opus)
- Related ADRs: 0001, 0007 · Risks: R1, R2, R5, R6, R7

## Intent
Before building anything, prove on the owner's real PC that a theme made of `color.ini` + `user.css` recolours the
*whole* Spotify interface through Spicetify, and that a photo wallpaper can show behind it. This de-risks everything after it.

## Success looks like
- Desktop Spotify (not the Store build) is installed and works.
- A deliberately garish test theme visibly recolours every main screen. Anything that stays unchanged is listed.
- A test wallpaper shows behind the panels.
- `spicetify restore` returns Spotify to stock.

## Out of scope
- Any app code. This intent is manual and exploratory, and it's documented.

## Units

### U-01: Owner switches to desktop Spotify · Phase A · status: done (re-confirmed in A0)
**Delivers:** Store build removed, spotify.com build installed.
**Acceptance criteria:**
- [x] `Test-Path "$env:APPDATA\Spotify\Spotify.exe"` → `True`. Evidence: file found at `C:\Users\GLOBAL\AppData\Roaming\Spotify\Spotify.exe` (2026-12-10, `[observed]` via file search)
- [x] `Get-AppxPackage *Spotify*` → nothing. Evidence: command run in A0 on 2026-12-10 returned no package (`[observed]`); Spotify.exe file version 1.3.13.2972
**How:** the agent asks the owner (ask-the-human) to follow `docs/how-to/switch-to-desktop-spotify.md`. **The agent never uninstalls apps itself.**

### U-02: Install Spicetify + back up stock Spotify · Phase A · status: done
**Acceptance criteria:**
- [x] `spicetify -v` prints a version. Record it in `docs/reference/environment.md`. Evidence: `2.46.7` (`%LOCALAPPDATA%\spicetify\spicetify.exe -v`, 2026-12-10)
- [x] `spicetify backup apply` succeeds. Spotify opens normally. Evidence: exit 0, "Backed up app files … Applied additional modifications"; one warning "Could not detect Spotify build type in spotify.dll, skipping validation"; 7 Spotify processes running afterwards; owner then used Spotify normally (screenshots)
**How:** get the owner's OK first (it downloads and runs Spicetify's official installer from spicetify.app). Show the exact command.
Close Spotify before applying. Warn the owner that the music will stop.

### U-03: Spike: colour coverage · Phase A · status: done
**Delivers:** `spike/ThemeStudioSpike/color.ini` with each role set to a distinct loud colour (e.g. `main` = magenta,
`sidebar` = cyan, `button` = orange…), applied via Spicetify.
**Acceptance criteria:**
- [x] Screenshots (computer-use, or ask the owner) of Home, a playlist, search, Now Playing view, the right-click menu, settings, and the lyrics view. Evidence: computer-use is policy-blocked for Spotify, so the owner pasted all 7 into the chat (2026-12-10, not saved as files)
- [x] `docs/explanation/spike-findings.md` lists, per screen, which roles appeared where, and anything left unthemed.
- [x] `docs/reference/colour-roles.md` updated to the *observed* behaviour, and its "unverified" note removed. R1 and R7 are closed in `risks.md`. Evidence: R7 closed; R1 **mitigated** (not fully closed: album-art areas stay Spotify-coloured); new R8 for token-name drift

### U-04: Spike: wallpaper · Phase A · status: done
**Acceptance criteria:**
- [x] A test `user.css` shows a photo behind translucent panels, delivered as a data URI (or the working alternative), with blur via CSS `filter` or `backdrop-filter`. Evidence: owner screenshots (Home, playlist, menu) show the blurred test picture behind the panels; data URI + `backdrop-filter: blur(12px)`
- [x] The exact selectors used are recorded in `spike-findings.md`, marked "version-fragile", with the Spotify version noted. R2 and R6 are closed or updated. Evidence: spike-findings finding 5; R6 closed, R2 updated

### U-05: Restore + cleanup · Phase A · status: done
**Acceptance criteria:**
- [x] `spicetify restore` gives stock Spotify. The owner confirms music plays. Evidence: `Restored Spotify` exit 0, `Apps` back to `login.spa` + `xpui.spa` only; owner picked "Yes, normal and playing"
- [x] The spike files are committed under `spike/` for reference: `docs(spike): …`.

## Bolt log
| Date | Model | Units | Result | Commits |
|---|---|---|---|---|
| 2026-12-10 | Opus 5.5 (planning session) | U-01 | Owner switched to desktop Spotify and installed the hooks settings. Verified by file search | committed by Phase A in A0 |
| 2026-12-10 | Opus 5.5 (Phase A) | U-02 | Spicetify 2.46.7 installed from the official GitHub release (installer steps run directly to skip its Marketplace prompt, which defaults to Yes when unattended). Backup + apply OK on Spotify 1.3.13, which is above Spicetify's stated support range (≤1.3.9) but works | this commit |
| 2026-12-10 | Opus 5.5 (Phase A) | U-03 | Static scan of the patched Spotify styles showed `color.ini` alone can't recolour Spotify 1.3.13 (Encore tokens aren't bridged). Spike `user.css` adds a token bridge; owner screenshots of 7 screens show no stock green. Album-art-driven areas stay Spotify's. Review: inline (ADR-0013), docs-only change, no blockers | this commit |
| 2026-12-10 | Opus 5.5 (Phase A) | U-04 | Wallpaper spike: generated test picture as data URI on `body`, frame `backdrop-filter` blur, translucent token bridge. Works; C6 readability risk seen where a bright blob sits behind text. Review: inline, no blockers (spike script is throwaway, build output git-ignored) | this commit |
| 2026-12-10 | Opus 5.5 (Phase A) | U-05 | `spicetify restore` OK, owner confirmed normal look and music. Spike files kept under `spike/` | next commit |
