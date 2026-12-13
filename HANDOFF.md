# HANDOFF: start here (every session)

Entry point for every new Claude session on Morphfy JS Atelier (formerly Theme Studio). Read this, then `CLAUDE.md` (all rules), `owner-log/preferences.md`,
the newest `owner-log/<date>.md` and `intents/README.md`. **Keep this file short** (owner, 2026-12-11, P21): when work is finished, delete it from here.
Git history and the intent bolt logs keep the record. Skip every intent file whose first lines say `done: true`.

---

## 1. Current state  *(rewrite at the end of every session, don't append)*

**DO NOT PUSH (owner, 2026-12-13, P27).** Commits on this PC after `5988dbe` are **not published**: a push would release them. They try a test copy first; push only when they say it is done.
Waiting for their verdict: small pictures of saved designs that show big on hover (I-009 U-05, they may want it changed), tinted buttons (I-016 U-03, ADR-0027), one shortcut box + file name + rows (I-007 U-11), slider (I-008 U-12).

**As of 2026-12-13: v1.0.0 signed off, plus **v1.0.2** with fixes for two reports of the owner (eyedropper; photos as icons and the shortcut), installed on their PC the same day; then **v1.1.0** (grouped Icons menu, see-through shortcut pictures, version line, page-scroll, compare-switch and Apply-hover fixes: I-007 U-09/U-10, I-008 U-11), also installed.** All intents are done. Versions are made by the release pipeline (ADR-0020; never tag by hand).
The app is **Morphfy JS Atelier** ("for now"; hidden names, data folder and identifier still say theme-studio, so designs and updates carry on). It is installed on the owner's PC and updates itself.
The app is one page (I-015). The **button in Spotify** (ADR-0025) was removed by the owner while testing; they can add it again in Settings.
Maintaining it: after a Spotify update the app shows a banner; for Spicetify upgrades see `docs/how-to/reapply-after-spotify-update.md`. The Claude app keeps a private AppData: see `docs/reference/environment.md`.

**Open report (2026-12-12, 22:16):** Spotify showed "Something went wrong / Try reloading the page" after the photo design `photo-b4ecf289-a4-da00` was applied. Seen then: Spotify 1.3.13.2972, Spicetify 2.46.7 (newest), no extensions or custom apps (the button had been removed), `experimental_features = 1`. CSS alone cannot raise that page `[inferred]`. Cause not found. **Reload page fixed it** (owner). If it comes back: ask which page; with their OK, restore and see whether it still happens.

**Standing rules that matter most now:** ask before installing or downloading anything, naming the newest version (P19) · never ring the owner while they sleep (P16) ·
no engine public API, theme format or ADR changes without asking (ADR-0011) · no subagents (ADR-0013) ·
every bug gets a red → green → red → green regression test (ADR-0012) · **commit types decide releases** (ADR-0020): a user-visible change is `feat`/`fix`; CI/build-only is `build`.

---

## 2. What is left (nothing is waiting to be built)

- **Licence:** GitHub has an MIT `LICENSE`; the README says "all rights reserved". The owner decides.
- **Confirmed by the owner (2026-12-13):** the eyedropper in the installed app. Then they saw their picture come out as an outline: fixed (I-007 U-08) in v1.0.3, installed on their PC the same day.
- **Not confirmed by the owner:** the icons on real Spotify (above all the heart and the saved tick, whose hooks changed on 2026-12-13), the photo shortcut in the installed app, the sounds. Fix what they report.
- **Ideas backlog** (`owner-log/ideas.md`): go through it with the owner if they want a v2.
- An old 0.4.1 copy is still installed inside the Claude app's private storage; do not uninstall it for them.

---

## 3. How to start a session

1. Claude desktop app → **Code** tab → new session → folder **`C:\Users\GLOBAL\Music\spotify customizer`**, model **Sonnet** (Phase B).
2. Paste this and send:
```
You are the Phase B (Sonnet) implementer for Morphfy JS Atelier. Read HANDOFF.md, CLAUDE.md, owner-log/preferences.md,
the newest owner-log entry and intents/README.md, then load the theme-studio-workflow skill and follow it.
Ask what I want changed; HANDOFF.md section 2 lists what is open. One commit per unit, pushing after each.
Do not change the engine's public API, the theme file format or any ADR without asking me first (ADR-0011).
Never assume code works: test every unit at every level it touches, and fix every bug with a red-green-red-green
regression test (ADR-0012). I am not a software engineer: decide technical questions yourself; ask me only via AskUserQuestion.
Never ring my PC or phone while I'm asleep: write questions into HANDOFF "Current state" instead.
Log anything I say in owner-log. Keep the docs short: delete finished work from HANDOFF, flag finished intents done: true.
End with a HANDOFF update.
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
