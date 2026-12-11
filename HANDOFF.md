# HANDOFF: start here (every session)

Entry point for every new Claude session on Theme Studio. Read this, then `CLAUDE.md` (all rules), `owner-log/preferences.md`,
the newest `owner-log/<date>.md` and `intents/README.md`. **Keep this file short** (owner, 2026-12-11, P21): when work is finished, delete it from here.
Git history and the intent bolt logs keep the record. Skip every intent file whose first lines say `done: true`.

---

## 1. Current state  *(rewrite at the end of every session, don't append)*

**As of 2026-12-11 (late), Phase B (Sonnet).** Released and tagged: `v0.1.0` (M1), `v0.2.0` (M2), `v0.3.0` (M3, checked on real Spotify).
**Everything that needed no owner is built and tested; everything left needs the owner** (a sign-off, a picture, a pick, a download OK, or a Spotify restart).

Built since `v0.3.0`, **not yet looked at by the owner on real Spotify:**
- **M4 photo** (Photo screen, wallpaper) and favourites, zoom buttons, resizable left panel, app shell (Settings, 5 app themes, own title bar, welcome, sounds).
- **M5 icons** (I-007 U-01 to U-04): new **Icons** screen: 3 packs (Rounded, Bold, Solid), per-icon switch, own picture (upload SVG/PNG/WebP, SVG cleaned by `sanitiseSvg`), free online icon search (Iconify; only no-credit licences), a "Spotify (Theme Studio)" shortcut with the logo icon. Tutorial `docs/tutorials/change-icons.md` written.
- **M6 safety** (I-005 U-01 to U-04): "Spotify updated, re-apply" banner, Restore button (My designs), plain-language errors guard, friendly guide when Spotify or Spicetify is missing.
- Fixed: a flaky parallel-save test was a real Windows race (`write_atomic` now retries a refused rename).

**Last gates (2026-12-11):** `npm run check` green · e2e 57 · perf 14 · system 8 spec files (real built app, real PowerShell shortcut) · `test:all` not re-run as one command after the last commit.
Spotify itself was **not touched** this session; it still wears the owner's forced-font design and works.
A leftover `vite` dev server from an earlier session is still running on port 1420 (not started by this session; if e2e tests show a blank page, `touch src/ui/App.tsx` or stop that process).

**Waiting on the owner (ask via AskUserQuestion when they are awake, never while they sleep, P16):**
1. **Real-Spotify check, one restart for everything** (P17 only covered the night): apply a photo design with wallpaper (M4), an icon pack (M5), then OK each. Then Claude tags `v0.4.0` and `v0.5.0`. Icon selectors are `[inferred]` until this check (`docs/reference/icons.md`); `logo`, `home`, `search` are the weakest guesses.
2. **Installer (M6, I-005 U-05):** `npm run build` needs Tauri's NSIS tool (a small download from GitHub; P19 says ask first, newest version to be named). Then the owner installs the built app, confirms the Start-menu shortcut, and signs off `v1.0.0`.
3. **Look at** zoom and the resizable panel, the Home page, sounds, title bar (older question).
4. **Logo picture** (I-008 U-06), **OK for a Theme Studio button inside Spotify** (U-07, needs an ADR first), **pick of the app name** (U-08).
5. **Question:** should the Spotify look-alike preview also show the chosen icons? (Not built: the Icons screen shows them on cards instead.)

**Standing rules that matter most now:** ask before installing or downloading anything, naming the newest version (P19) · never ring the owner while they sleep (P16) ·
no engine public API, theme format or ADR changes without asking (ADR-0011; new engine exports are fine if documented in `docs/reference/engine-api.md`; this session added `sanitiseSvg` and new `Adapters` methods) · no subagents (ADR-0013) ·
every bug gets a red → green → red → green regression test (ADR-0012).

---

## 2. What is left to do (in this order)

| # | Unit | What happens | Owner needed? |
|---|---|---|---|
| 1 | I-008 U-06 | **Logo**: put the owner's picture in the app (the ChatGPT prompt was already given) | yes (picture) |
| 2 | I-008 U-07 | **Theme Studio button inside Spotify** (Spicetify extension + a link that opens the app; needs an ADR) | yes (OK first) |
| 3 | I-008 U-08 | **App name**: owner picks from the list, changed in one place (`APP_TITLE`) | yes (pick) |
| 4 | **M4** I-004 sign-off | real-Spotify check of a photo design with wallpaper (restarts Spotify), owner OK, tag `v0.4.0` (run `npm run test:all` first) | yes |
| 5 | **M5** I-007 U-05 | real-Spotify check of an icon pack, owner OK, tag `v0.5.0` | yes |
| 6 | **M6** I-005 U-05 | `npm run build` (installer), owner installs it, README status "v1.0.0 released", tag `v1.0.0` | yes (download OK, install, sign-off) |

Optional, only if the owner wants it: a true blackletter font for the gothic theme (download, so ask first, P19).

**Before each milestone tag:** `npm run test:all` green · coverage floors (engine ≥ 95 %, overall ≥ 80 %) · real-Spotify checklist (`docs/reference/testing.md` §5) with the owner's OK.
**Phase B exit gate:** every intent `done: true` · `test:all` green · `v1.0.0` tagged and pushed · all tutorials written · the owner uses the installed app (not dev mode) ·
this file explains how to maintain the app (Spotify updates: the app now shows a banner; Spicetify upgrades: see `docs/how-to/reapply-after-spotify-update.md`) · ideas backlog reviewed with the owner for a possible v2.

---

## 3. How to start a session

1. Claude desktop app → **Code** tab → new session → folder **`C:\Users\GLOBAL\Music\spotify customizer`**, model **Sonnet** (Phase B).
2. Paste this and send:
```
You are the Phase B (Sonnet) implementer for Theme Studio. Read HANDOFF.md, CLAUDE.md, owner-log/preferences.md,
the newest owner-log entry and intents/README.md, then load the theme-studio-workflow skill and follow it.
Work through the list in HANDOFF.md section 2 in order, one unit at a time, one commit per unit, pushing after each.
Do not change the engine's public API, the theme file format or any ADR without asking me first (ADR-0011).
Never assume code works: test every unit at every level it touches, and fix every bug with a red-green-red-green
regression test (ADR-0012). I am not a software engineer: decide technical questions yourself; ask me only via AskUserQuestion.
Never ring my PC or phone while I'm asleep: write questions into HANDOFF "Current state" instead.
Log anything I say in owner-log. Keep the docs short: delete finished work from HANDOFF, flag finished intents done: true.
Finish with the v1.0.0 release and a final HANDOFF update.
```
3. A session can run out of context. Open a new one with the same prompt: section 1 and the intent bolt logs say where to resume.

---

## 4. If something goes wrong

| Situation | Do |
|---|---|
| Spotify broken | `spicetify restore` now (or **Restore original Spotify** in My designs), then escalate (`ask-the-human`) |
| `npm run check` red at session start | Fix it first, as its own `fix(...)` commit |
| Push rejected (auth) | Ask the owner to run `gh auth login --web` in a terminal |
| Hooks say "Git Bash wasn't found" | Owner fully quits and reopens the Claude app (tray icon → Quit) |
| Two different attempts failed | Stop, send a problem report via `ask-the-human` |
| Context is running out | Rewrite section 1, update the intent bolt log, commit and push, tell the owner to start a new session |
| Needs an engine/API change | Escalate; the owner's OK is needed (ADR-0011) |
