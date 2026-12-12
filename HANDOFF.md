# HANDOFF: start here (every session)

Entry point for every new Claude session on Morphfy JS Atelier (formerly Theme Studio). Read this, then `CLAUDE.md` (all rules), `owner-log/preferences.md`,
the newest `owner-log/<date>.md` and `intents/README.md`. **Keep this file short** (owner, 2026-12-11, P21): when work is finished, delete it from here.
Git history and the intent bolt logs keep the record. Skip every intent file whose first lines say `done: true`.

---

## 1. Current state  *(rewrite at the end of every session, don't append)*

**As of 2026-12-12, Phase B (Sonnet).** Versions are made by the release pipeline (ADR-0020; never tag by hand); `v0.12.0` has the palette themes, templates and gradients. Nothing is waiting to be built.
The app is one page (I-015). The **Morphfy JS Atelier button in Spotify** (I-008 U-07, ADR-0025) works on the owner's Spotify.
**v0.18.0 is installed on their PC** (2026-12-12, at their request) and their button runs from that copy. They are testing it and will send results.
The background gradient (I-017, ADR-0024) is owner-approved on real Spotify.
**Open report (2026-12-12, 22:16):** Spotify showed "Something went wrong / Try reloading the page" after the photo design `photo-b4ecf289-a4-da00` was applied. Seen then: Spotify 1.3.13.2972, Spicetify 2.46.7 (newest), no extensions or custom apps (the button had been removed), `experimental_features = 1`. CSS alone cannot raise that page `[inferred]`. Cause not found. **Reload page fixed it** (owner). If it comes back: ask which page; with their OK, restore and see whether it still happens.
**Open report (2026-12-12):** Spotify once showed "not responding" after that apply; reopening fixed it. Six timed restarts did not reproduce it. If it recurs, examine it while still frozen (ask them not to close it).
The Claude app's private storage: see `docs/reference/environment.md`. The **app icon** is the owner's pick from 2026-12-12 (record, treble clef, dot patches; masters in `assets/app-icon/`, I-008 U-06, done): they said to leave it for now. Drafts are local in `icon-ideas/`. The app is named **Morphfy JS Atelier** ("for now"; hidden names, data folder and identifier still say theme-studio, so designs and updates carry on).

**Last gates (2026-12-12):** `npm run check`, e2e, perf and system all green after the longer name and the new welcome (I-008 U-09).

**Waiting on the owner (ask via AskUserQuestion when awake, never while asleep, P16):**
1. **Sign-off** for the installed app (I-005 U-05): they said on 2026-12-12 that what they tested works (not which parts). Still to hear about: Start-menu shortcut, everyday use, photo design and icons on real Spotify. Then **v1.0.0**: after `test:all` green and the coverage floors, run the Release workflow by hand with version `1.0.0`, set finished intents `done: true`.
2. **Licence:** GitHub has an MIT `LICENSE`; the README says "all rights reserved". Owner decides.
3. Nothing on the name: **Morphfy JS Atelier**, "for now" (2026-12-12). An old **0.4.1** copy is still installed inside the Claude app's private storage (see `docs/reference/environment.md`); its Desktop shortcut went to the Recycle Bin at their request. Do not uninstall it for them.

**Standing rules that matter most now:** ask before installing or downloading anything, naming the newest version (P19) · never ring the owner while they sleep (P16) ·
no engine public API, theme format or ADR changes without asking (ADR-0011) · no subagents (ADR-0013) ·
every bug gets a red → green → red → green regression test (ADR-0012) · **commit types decide releases** (ADR-0020): a user-visible change is `feat`/`fix`; CI/build-only is `build`.

---

## 2. What is left to do (in this order)

| # | Unit | What happens | Owner needed? |
|---|---|---|---|
| 2 | **M6** I-005 U-05 | owner tests the installed app, confirms the Start-menu shortcut, signs off; Claude runs the Release workflow with `1.0.0`; README status "v1.0.0 released"; intents `done: true` | yes |

Optional, only if the owner wants it: a true blackletter font for the gothic theme (download, so ask first, P19).

**Before the `v1.0.0` run:** `npm run test:all` green · coverage floors (engine ≥ 95 %, overall ≥ 80 %) · the owner's OK.
**Phase B exit gate:** every intent `done: true` · `test:all` green · `v1.0.0` tagged and pushed · all tutorials written · the owner uses the installed app (not dev mode) ·
this file explains how to maintain the app (Spotify updates: the app now shows a banner; Spicetify upgrades: see `docs/how-to/reapply-after-spotify-update.md`) · ideas backlog reviewed with the owner for a possible v2.

---

## 3. How to start a session

1. Claude desktop app → **Code** tab → new session → folder **`C:\Users\GLOBAL\Music\spotify customizer`**, model **Sonnet** (Phase B).
2. Paste this and send:
```
You are the Phase B (Sonnet) implementer for Morphfy JS Atelier. Read HANDOFF.md, CLAUDE.md, owner-log/preferences.md,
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
