# HANDOFF: start here (every session)

Entry point for every new Claude session on Theme Studio. Read this, then `CLAUDE.md` (all rules), `owner-log/preferences.md`,
the newest `owner-log/<date>.md` and `intents/README.md`. **Keep this file short** (owner, 2026-12-11, P21): when work is finished, delete it from here.
Git history and the intent bolt logs keep the record. Skip every intent file whose first lines say `done: true`.

---

## 1. Current state  *(rewrite at the end of every session, don't append)*

**As of 2026-12-11 (evening), Phase B (Sonnet).** Tags so far: `v0.1.0` to `v0.3.0`. **From now on the release pipeline makes the version tags** (ADR-0020, `docs/how-to/release-and-update.md`): never tag by hand.
The owner tried the app on **real Spotify: photo + wallpaper (M4), icons (M5), zoom and the resizable panel all work.** Their change requests of that test are built:
no sideways scroll bars in any left panel (`tests/e2e/panel-fit.spec.ts`), playlist/album headers see-through on a photo wallpaper (no dark square), and the look-alike preview shows the chosen icons (the Icons screen now sits in the left panel beside the preview).

**One-click updates (I-011, ADR-0020):** the app looks for a newer version at start and every 6 hours and shows **Update now / Later**; the pipeline `.github/workflows/release.yml` builds, signs and publishes a GitHub release for every push with a `feat`/`fix`/`perf`/`!` commit.
Built and tested (unit, e2e, system test in the real app). **Not yet proven on GitHub:** the signing secret `TAURI_SIGNING_PRIVATE_KEY` could not be set by Claude (blocked by the permission check). Until it is set, the workflow's build fails.
Set it with `gh secret set TAURI_SIGNING_PRIVATE_KEY --repo MiniLeksi/spotify-theme-studio < "%APPDATA%\ThemeStudio\keys\updater.key"` (or on GitHub: Settings → Secrets and variables → Actions). Then push (or re-run the workflow), confirm the first release (expected `v0.4.0`) has the installer, `.sig` and `latest.json`, and tick I-011 U-04.

**Last gates (2026-12-11):** `npm run check` green · e2e 69 · perf 14 · system 9 spec files (incl. the update spec) on the last code commit. Spotify itself was not touched by Claude this session.
A leftover `vite` dev server from an earlier session may still run on port 1420 (not started by Claude; if e2e shows a blank page, `touch src/ui/App.tsx`).
The GitHub repo also has a `LICENSE` (MIT, added by Stefan Marinkov on GitHub); the README still says "all rights reserved". **Owner to decide which is right.**

**Releases work (2026-12-11):** `v0.4.0` and `v0.4.1` are on GitHub. **The owner installed `v0.4.0` and the one-click update to `v0.4.1` worked (verified on their PC); the owner's PC now has 0.4.1 installed via the installer.** I-011 is done. Type CI/build-only changes `build`, not `fix`, or they make a release.
**CI (I-012):** U-02 done: `scripts/verify-release.ts` + `installer-smoke.yml` (install/start/uninstall on a clean machine, passed by hand). Their glue in `release.yml` is **unexercised until the next feat/fix release: check that run.** U-01: `ci.yml` runs 6 parallel jobs, all green; the built-app job lives apart in `system.yml` (by hand or weekly) because ( the app window does not start on GitHub's runner, see the intent for the next ideas). Rust is the longest job (9 min cold).

**Waiting on the owner (ask via AskUserQuestion when awake, never while asleep, P16):**
1. **Install** the `setup.exe` from the Releases page once and say it works (I-005 U-05 / M6); then the update bar for `v0.4.1` shows by itself.
2. **Sign-off for `v1.0.0`** after using the installed app (Claude then runs the Release workflow by hand with version `1.0.0`, flags the intents `done: true`).
3. **Logo picture** (I-008 U-06, owner said it can wait), **OK for a Theme Studio button inside Spotify** (U-07, needs an ADR first), **pick of the app name** (U-08).
4. Decide the licence line (above).

**Standing rules that matter most now:** ask before installing or downloading anything, naming the newest version (P19) · never ring the owner while they sleep (P16) ·
no engine public API, theme format or ADR changes without asking (ADR-0011) · no subagents (ADR-0013) ·
every bug gets a red → green → red → green regression test (ADR-0012) · **commit types decide releases** (ADR-0020): a user-visible change is `feat`/`fix`, not `chore`.

---

## 2. What is left to do (in this order)

| # | Unit | What happens | Owner needed? |
|---|---|---|---|
| 1 | I-011 | owner installs `v0.4.0`, sees the update to `v0.4.1`, presses the button; then I-011 `done: true` | yes |
| 1b | **I-012** | U-01 to U-03 done. Open: make the built-app job work on GitHub (WebDriver `DevToolsActivePort`; the app itself starts there), split the Rust job (9 min cold), and check the first real release run (verify + smoke glue) | no |
| 1c | **I-013 glass menus** | built (Menus screen, engine, preview; tests green). **Owner: apply a design with Frosted glass and one with Tinted in the real Spotify and look at the three dots and a right-click menu, with and without a photo wallpaper (U-03).** Ask before restarting Spotify. Ask the owner again if other looks come up | yes |
| 2 | **M6** I-005 U-05 | owner installs from the Releases page, confirms the Start-menu shortcut, signs off; Claude runs the Release workflow with `1.0.0`; README status "v1.0.0 released"; intents `done: true` | yes |
| 3 | I-008 U-06 | **Logo**: put the owner's picture in the app | yes (picture; owner said later) |
| 4 | I-008 U-07 | **Theme Studio button inside Spotify** (Spicetify extension + a link that opens the app; needs an ADR) | yes (OK first) |
| 5 | I-008 U-08 | **App name**: owner picks from the list, changed in one place (`APP_TITLE`) | yes (pick) |

Optional, only if the owner wants it: a true blackletter font for the gothic theme (download, so ask first, P19).

**Before the `v1.0.0` run:** `npm run test:all` green · coverage floors (engine ≥ 95 %, overall ≥ 80 %) · the owner's OK.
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
