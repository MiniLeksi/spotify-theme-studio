# I-001: Prove Spotify can be recoloured on this PC

- Status: todo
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

### U-01: Owner switches to desktop Spotify · Phase A · status: done (re-confirm with the commands in A0)
**Delivers:** Store build removed, spotify.com build installed.
**Acceptance criteria:**
- [x] `Test-Path "$env:APPDATA\Spotify\Spotify.exe"` → `True`. Evidence: file found at `C:\Users\GLOBAL\AppData\Roaming\Spotify\Spotify.exe` (2026-12-10, `[observed]` via file search)
- [x] `Get-AppxPackage *Spotify*` → nothing. Evidence: no `SpotifyAB*` package data folder left (`[inferred]`; the shell was unavailable, so A0 re-runs the real command)
**How:** the agent asks the owner (ask-the-human) to follow `docs/how-to/switch-to-desktop-spotify.md`. **The agent never uninstalls apps itself.**

### U-02: Install Spicetify + back up stock Spotify · Phase A · status: todo
**Acceptance criteria:**
- [ ] `spicetify -v` prints a version. Record it in `docs/reference/environment.md`.
- [ ] `spicetify backup apply` succeeds. Spotify opens normally.
**How:** get the owner's OK first (it downloads and runs Spicetify's official installer from spicetify.app). Show the exact command.
Close Spotify before applying. Warn the owner that the music will stop.

### U-03: Spike: colour coverage · Phase A · status: todo
**Delivers:** `spike/ThemeStudioSpike/color.ini` with each role set to a distinct loud colour (e.g. `main` = magenta,
`sidebar` = cyan, `button` = orange…), applied via Spicetify.
**Acceptance criteria:**
- [ ] Screenshots (computer-use, or ask the owner) of Home, a playlist, search, Now Playing view, the right-click menu, settings, and the lyrics view.
- [ ] `docs/explanation/spike-findings.md` lists, per screen, which roles appeared where, and anything left unthemed.
- [ ] `docs/reference/colour-roles.md` updated to the *observed* behaviour, and its "unverified" note removed. R1 and R7 are closed in `risks.md`.

### U-04: Spike: wallpaper · Phase A · status: todo
**Acceptance criteria:**
- [ ] A test `user.css` shows a photo behind translucent panels, delivered as a data URI (or the working alternative), with blur via CSS `filter` or `backdrop-filter`.
- [ ] The exact selectors used are recorded in `spike-findings.md`, marked "version-fragile", with the Spotify version noted. R2 and R6 are closed or updated.

### U-05: Restore + cleanup · Phase A · status: todo
**Acceptance criteria:**
- [ ] `spicetify restore` gives stock Spotify. The owner confirms music plays.
- [ ] The spike files are committed under `spike/` for reference: `docs(spike): …`.

## Bolt log
| Date | Model | Units | Result | Commits |
|---|---|---|---|---|
| 2026-12-10 | Opus 5.5 (planning session) | U-01 | Owner switched to desktop Spotify and installed the hooks settings. Verified by file search | committed by Phase A in A0 |
