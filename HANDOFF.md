# HANDOFF: start here (every session)

Entry point for every new Claude session on Theme Studio. Read this, then `CLAUDE.md` (all rules), `owner-log/preferences.md`,
the newest `owner-log/<date>.md` and `intents/README.md`. **Keep this file short** (owner, 2026-12-11, P21): when work is finished, delete it from here.
Git history and the intent bolt logs keep the record. Skip every intent file whose first lines say `done: true`.

---

## 1. Current state  *(rewrite at the end of every session, don't append)*

**As of 2026-12-11, Phase B (Sonnet).** Released and tagged: `v0.1.0` (M1 one colour), `v0.2.0` (M2 part editor with the Force option, checked on real Spotify).
Built, tests green, **not yet signed off by the owner:** **M3** (templates gallery, mixing, My designs, Home page) and the app shell (Settings and 5 app themes,
own title bar, gothic "Hi Johnny" welcome, duck quack and surprise sounds). The latest build of the app was started by Claude for the owner (the owner closes it themselves).

**Last gates (2026-12-11):** `npm run check` green · e2e 33 · perf 14 · system 6 spec files · coverage 96.8 % overall, engine 99.2 %.
Spotify was not touched after the Force check; it still wears the owner's forced-font design and works.

**Waiting on the owner (ask via AskUserQuestion when they are awake and not sleeping, P16):**
1. M3 sign-off: look at Templates, mixing and My designs; real-Spotify check of a template (restarts Spotify, needs their yes). Then Claude tags `v0.3.0`.
2. Do the sounds sound right? Do the title bar, welcome and Home look right in the real app?
3. Logo picture (I-008 U-06), OK for the Spotify button (U-07), pick of the app name (U-08).

**Standing rules that matter most now:** ask before installing or downloading anything, naming the newest version (P19) · never ring the owner while they sleep (P16) ·
no engine public API, theme format or ADR changes without asking (ADR-0011; new engine exports are fine if documented in `docs/reference/engine-api.md`) · no subagents (ADR-0013) ·
every bug gets a red → green → red → green regression test (ADR-0012).

---

## 2. What is left to do (in this order)

| # | Unit | What happens | Owner needed? |
|---|---|---|---|
| 1 | I-009 U-03 | **Favourites:** star fonts (built-in / This PC / Google) and used colours, "Favourites only" filter, remembered, keyboard-operable | no |
| 2 | I-003 sign-off | `npm run test:all`, real-Spotify check of a template, owner OK, tag `v0.3.0` (`git push --tags`) | yes (Spotify restart) |
| 3 | I-008 U-06 | **Logo**: put the owner's picture in the app (the ChatGPT prompt was already given) | yes (picture) |
| 4 | I-008 U-07 | **Theme Studio button inside Spotify** (Spicetify extension + a link that opens the app; needs an ADR) | yes (OK first) |
| 5 | I-008 U-08 | **App name**: owner picks from the list, changed in one place (`APP_TITLE`) | yes (pick) |
| 6 | **M4** I-004 U-03…U-05 | **Photo**: tab with drag-drop and picker, palette swatches, wallpaper toggle, blur and darken sliders, five looks + grain, tutorial `photo-theme.md`, sign-off, tag `v0.4.0` | yes (sign-off) |
| 7 | **M5** I-007 U-02…U-05 | **Icons and logo**: ≥ 3 icon packs, upload (SVG cleaned by a new `sanitiseSvg`) and online icon search, desktop shortcut icon, tutorial `change-icons.md`, sign-off, tag `v0.5.0` | yes (sign-off) |
| 8 | **M6** I-005 U-01…U-05 | **Never stuck**: "Spotify updated, re-apply" banner, Restore button, plain-language errors on every screen, environment guide screen, `npm run build` (installed app), sign-off, tag `v1.0.0`, README status "v1.0.0 released" | yes (sign-off) |

Optional, only if the owner wants it: a true blackletter font for the gothic theme (download, so ask first, P19).

**Before each milestone tag:** `npm run test:all` green · coverage floors (engine ≥ 95 %, overall ≥ 80 %) · real-Spotify checklist (`docs/reference/testing.md` §5) with the owner's OK.
**Before writing code for a unit:** read `docs/reference/engine-api.md` and the "Phase B contract" section of that intent.
**Phase B exit gate:** every intent `done: true` · `test:all` green · `v1.0.0` tagged and pushed · all tutorials written · the owner uses the installed app (not dev mode) ·
this file explains how to maintain the app (Spotify updates, Spicetify upgrades) · ideas backlog reviewed with the owner for a possible v2.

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
| Spotify broken | `spicetify restore` now, then escalate (`ask-the-human`) |
| `npm run check` red at session start | Fix it first, as its own `fix(...)` commit |
| Push rejected (auth) | Ask the owner to run `gh auth login --web` in a terminal |
| Hooks say "Git Bash wasn't found" | Owner fully quits and reopens the Claude app (tray icon → Quit) |
| Two different attempts failed | Stop, send a problem report via `ask-the-human` |
| Context is running out | Rewrite section 1, update the intent bolt log, commit and push, tell the owner to start a new session |
| Needs an engine/API change | Escalate; the owner's OK is needed (ADR-0011) |
