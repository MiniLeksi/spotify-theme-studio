# HANDOFF: start here (every session)

Entry point for every new Claude session on Theme Studio. Read this, then `CLAUDE.md` (all rules), `owner-log/preferences.md`,
the newest `owner-log/<date>.md` and `intents/README.md`. **Keep this file short** (owner, 2026-12-11, P21): when work is finished, delete it from here.
Git history and the intent bolt logs keep the record. Skip every intent file whose first lines say `done: true`.

---

## 1. Current state  *(rewrite at the end of every session, don't append)*

**As of 2026-12-12, Phase B (Sonnet).** Latest release `v0.10.1` (the release pipeline makes every version tag: ADR-0020, `docs/how-to/release-and-update.md`; never tag by hand).
Built and checked on the owner's real Spotify: photo + wallpaper, icons, zoom, resizable panel, glass menus, one-click updates (0.4.0 to 0.4.1 verified on their PC). Done intents: I-001/2/3/6/9/11/12/13.
**New today (I-015, built, not yet seen by the owner): the app is now one page**: menus in a column on the left (One colour, Photo, Templates, Part editor, Icons, Menus, My designs; each drops open and folds, several can be open), the Spotify preview in the middle showing every change at once, Apply at its top right, Last applied inside My designs, new dark rounded look after the owner's reference picture. The owner will say what to fix next; the work continues in this session. Since then the owner asked for and got: no green dots and smaller version text, themed scroll bars, the program keeping its own colours, a "Hello Johnny" welcome in the app theme, a panel that really widens, readable update bars with a steady layout, Settings as one panel per setting, and a wider preview on a big window (U-02 to U-08). The owner approved the last round and went to sleep on 2026-12-12; tomorrow they will give more design, testing and optimizing tasks. Read `intents/I-015-one-page-studio.md` first.
**New (2026-12-12): palette themes and gradients (I-017, ADR-0024)**: six templates and six app themes from the owner's palettes, and a Gradient menu (Spotify background only). **Waits for the owner to Apply one on the real Spotify and look.** The owner OK'd the centred preview and two-column app themes (I-015 U-09). Logo and name: 26 icon ideas in `design/logo/`, names in `owner-log/ideas.md` X13/X14; the owner has not picked.

**New (2026-12-12): glass buttons (I-016, ADR-0022)**: a Buttons menu with Solid/Glass for Home+search, Create+library filters, and the player buttons. The owner confirmed Home, search, Create and the pills on the real Spotify, and the see-through Now Playing panel on a photo (I-004 U-06). The glass player buttons too: I-016 is done.
**The Claude app's private storage (2026-12-12):** Spicetify was copied to the real folders; see `docs/reference/environment.md`. The update signing key was copied to the owner's `%APPDATA%\ThemeStudio\keys` too (2026-12-12).
**All other items need the owner.** On 2026-12-12 the owner said they have **not yet installed and tried the installed app**, so **`v1.0.0` is on hold** (owner-log 2026-12-12). Nothing else can be built until they answer.

**Last gates (2026-12-12, I-015):** `npm run check` green (785 unit, 209 integration, Rust) · e2e 111 · perf 18 · system 9 spec files (before I-016; no Rust/IPC change since). A leftover `vite` dev server on port 1420 may run (not Claude's); if e2e shows a blank page, `touch src/ui/App.tsx`.

**Waiting on the owner (ask via AskUserQuestion when awake, never while asleep, P16):**
1. **Install** the newest `setup.exe` from the GitHub Releases page, check the Start-menu shortcut, use it a while, then say it works (I-005 U-05 / M6).
2. **Sign-off for `v1.0.0`**: then Claude runs the Release workflow by hand with version `1.0.0` (after `test:all` green and the coverage floors), sets the finished intents `done: true`, README status "v1.0.0 released".
3. **Logo picture** (I-008 U-06, can wait), **OK for a Theme Studio button inside Spotify** (U-07, needs an ADR first), **app name** (U-08, from the list in I-008).
4. **Licence:** GitHub has an MIT `LICENSE` (added by Stefan Marinkov); the README says "all rights reserved". Owner decides which is right.
5. **UI (idea X12):** the owner described the one-page studio (I-015) on 2026-12-12 and will review the first version; do further UI changes only as they describe them.

**Standing rules that matter most now:** ask before installing or downloading anything, naming the newest version (P19) · never ring the owner while they sleep (P16) ·
no engine public API, theme format or ADR changes without asking (ADR-0011) · no subagents (ADR-0013) ·
every bug gets a red → green → red → green regression test (ADR-0012) · **commit types decide releases** (ADR-0020): a user-visible change is `feat`/`fix`; CI/build-only is `build`.

---

## 2. What is left to do (in this order)

| # | Unit | What happens | Owner needed? |
|---|---|---|---|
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
