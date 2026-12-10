# HANDOFF: start here (every session)

This is the entry point for every new Claude session on Theme Studio. Read it fully, then `CLAUDE.md` (all rules),
`owner-log/preferences.md`, the newest `owner-log/<date>.md`, and `intents/README.md`.

---

## 1. Current state  *(update at the end of every session)*

**As of 2026-12-10, end of the planning + environment session (Claude Opus 5.5):**
- ✅ Design agreed with the owner → `docs/explanation/design.md`. 11 ADRs in `docs/adr/`. 5 intents in `intents/`.
- ✅ Docs skeleton (Diátaxis) is complete for everything that exists. Tutorials are scheduled for Phase B.
- ✅ Owner log started (`owner-log/`), with every owner message from the planning session.
- ✅ Tools installed and verified: Git 2.56, GitHub CLI 2.106, Node 26.15, Rust 1.100 (MSVC), VS 2022 C++ Build Tools.
- ✅ Project-local `.claude/`: 5 skills, a `reviewer` agent, 4 hook scripts (all pipe-tested; toast and ring verified on the PC).
- ✅ Git repo on `main`, pushed to the **public** GitHub repo https://github.com/MiniLeksi/spotify-theme-studio (owner chose public).
- ⚠️ **`.claude/settings.json` is NOT in the repo yet.** The safety classifier won't let an agent write its own settings, so the owner
  installs it (step 2.2 below). Until then, **no hooks are active**: no ring, no git-guard, no owner-log reminder.
  The rules in CLAUDE.md still apply. **First thing Phase A does: check whether `.claude/settings.json` exists. If it doesn't, ask the owner.**
- ⚠️ **Spotify is still the Microsoft Store build.** It blocks all Spicetify work (I-001 U-01).
- ❌ No application code exists yet. Spicetify is not installed.

**Next:** Phase A, Claude **Opus**, starting with I-001.

---

## 2. Owner: before starting Phase A (about 10 minutes)

1. **Switch Spotify to the desktop version:** follow `docs/how-to/switch-to-desktop-spotify.md`
   (uninstall the Store app → install from spotify.com → log in).
2. **Turn on the project hooks** (alerts, ringtone, git safety, diary reminder): run this once in PowerShell
   (it copies the prepared settings file into the project):
   ```powershell
   Copy-Item "C:\Users\GLOBAL\Music\spotify customizer\docs\reference\claude-settings.template.json" "C:\Users\GLOBAL\Music\spotify customizer\.claude\settings.json"
   ```
   The Phase A session then commits it.
3. Optional, so the ring reaches your phone: in the Claude app, turn on **Remote Control** for the session.

---

## 3. How to start a session

1. Claude desktop app → **Code** tab → new session → choose the folder **`C:\Users\GLOBAL\Music\spotify customizer`**.
2. Pick the model for the phase (**Opus** for Phase A, **Sonnet** for Phase B) in the model picker.
3. Paste the kickoff prompt for that phase (section 4 or 5) and send it.
4. Walk away if you like. When Claude needs you, Windows rings and shows the question.
5. A session can run out of context mid-phase. That's fine: open a new session with the same model and the same kickoff prompt.
   HANDOFF's "Current state" and the intent bolt logs say where to resume.

---

## 4. Phase A: Claude **Opus** (foundation + the hard parts)

### Kickoff prompt (paste as-is)
```
You are the Phase A (Opus) implementer for Theme Studio. Read HANDOFF.md, CLAUDE.md, owner-log/preferences.md,
the newest owner-log entry and intents/README.md, then load the theme-studio-workflow skill and follow it.
Work through the Phase A plan in HANDOFF.md section 4 in order, one unit at a time, one commit per unit, pushing after each.
I am not a software engineer: decide technical questions yourself and record them; ask me only via AskUserQuestion.
Log anything I say in owner-log. Stop at the Phase A exit gate and update HANDOFF.md for Phase B.
```

### Plan (in order; each line is one unit = one commit unless noted)

| # | Unit | What happens | Owner needed? |
|---|---|---|---|
| A0 | (pre-flight) | Check `.claude/settings.json` exists. If not, ask the owner to run step 2.2. Then commit it: `chore(claude): add project hooks settings`. Trigger one AskUserQuestion as a ring test ("Did your PC ring?"). Check tool versions against `docs/reference/environment.md` | yes (ring test) |
| A1 | I-001 U-01 | Check desktop Spotify is installed and the Store build is gone. If not, ask the owner to do section 2.1 | maybe |
| A2 | I-001 U-02 | Install Spicetify (show the command, get the OK), `spicetify backup apply` | yes (OK + Spotify restart) |
| A3 | I-001 U-03 | Garish test `color.ini`, apply, screenshot every screen, write `docs/explanation/spike-findings.md`, fix `colour-roles.md` | maybe (screenshots) |
| A4 | I-001 U-04 | Wallpaper spike: data-URI photo behind translucent panels; record the selectors | — |
| A5 | I-001 U-05 | `spicetify restore`, owner confirms music plays, commit `spike/` | yes |
| A6 | I-002 U-01 | Scaffold Tauri 2 + React + TS + Vite + Vitest + ESLint + Prettier; `npm run check` incl. clippy | — |
| A7 | I-002 U-02 | `colour.ts` + `contrast.ts`, test-first | — |
| A8 | I-002 U-03 | `scheme.ts` + property tests. Copy the role table into the reference docs | — |
| A9 | I-002 U-04 | `theme.ts` (schema/validator) + `render.ts` (color.ini/user.css) with snapshots | — |
| A10 | I-004 U-01 | `extract.ts`, photo palette (deterministic k-means in OKLab) + `schemeFromPhoto` | — |
| A11 | I-004 U-02 | Wallpaper CSS renderer + rule C6 | — |
| A12 | I-002 U-05 | Rust commands + TS adapters: detect env, write files atomically, apply, restore, theme store | yes (Spotify restart for the manual test) |
| A13 | I-002 U-06 | Minimal distinctive UI: One-colour tab, live preview, dark/light, Apply, status bar | yes (**M1 sign-off**) |
| A14 | (milestone) | Tag `v0.1.0`, push tags | — |
| A15 | I-002 U-07 | Refine the I-003/4/5 units with real signatures and paths; write ADRs for Phase A decisions; update this file's Current state + Phase B section; update the README status | — |

**Phase A exit gate** (all of these must be true; state them in the final HANDOFF update):
`npm run check` green · M1 confirmed by the owner on real Spotify · `v0.1.0` tagged and pushed · the engine's public API
documented in reference docs · Spotify left working · HANDOFF "Current state" says "Phase B ready".

---

## 5. Phase B: Claude **Sonnet** (features on a stable core)

**Start only when HANDOFF "Current state" says "Phase B ready".**

### Kickoff prompt (paste as-is)
```
You are the Phase B (Sonnet) implementer for Theme Studio. Read HANDOFF.md, CLAUDE.md, owner-log/preferences.md,
the newest owner-log entry and intents/README.md, then load the theme-studio-workflow skill and follow it.
Work through the Phase B plan in HANDOFF.md section 5 in order, one unit at a time, one commit per unit, pushing after each.
Do not change the engine's public API, the theme file format or any ADR without asking me first (ADR-0011).
I am not a software engineer: decide technical questions yourself and record them; ask me only via AskUserQuestion.
Log anything I say in owner-log. Finish with the v1.0.0 release and a final HANDOFF update.
```

### Plan (in order)

| # | Unit | What happens | Owner needed? |
|---|---|---|---|
| B1 | I-003 U-01 | 8 built-in templates + zero-adjustment tests | — |
| B2 | I-003 U-02 | Templates gallery tab | — |
| B3 | I-003 U-03 | Save / rename / delete (with undo), My themes tab | — |
| B4 | I-003 U-04 | Fine-tune panel (per-role colour editing, readability re-check) | — |
| B5 | I-003 U-05 | Tutorial `first-theme.md` with screenshots → **M2 sign-off** → tag `v0.2.0` | yes |
| B6 | I-004 U-03 | Photo tab: drag-drop, swatches, accent pick, image copy on save | — |
| B7 | I-004 U-04 | Wallpaper toggle + blur/dim sliders, JPEG re-encode, size cap | — |
| B8 | I-004 U-05 | Tutorial `photo-theme.md` → **M3 sign-off** → tag `v0.3.0` | yes |
| B9 | I-005 U-01 | "Spotify updated, re-apply" banner | — |
| B10 | I-005 U-02 | Restore original Spotify button | — |
| B11 | I-005 U-03 | Plain-language error messages for every error kind (+ test) | — |
| B12 | I-005 U-04 | Environment guide screen (Store Spotify / Spicetify missing) | — |
| B13 | I-005 U-05 | `npm run build`, owner installs it → **M4 sign-off** → tag `v1.0.0`, README status "v1.0.0 released" | yes |

**Phase B exit gate:** all intents `done` · `v1.0.0` tagged and pushed · every tutorial written · the owner uses the installed
app (not dev mode) · HANDOFF "Current state" describes how to maintain the app (Spotify updates, Spicetify upgrades) · ideas
backlog reviewed with the owner for a possible v2.

---

## 6. If something goes wrong

| Situation | Do |
|---|---|
| Spotify broken | `spicetify restore` now, then escalate (`ask-the-human`) |
| `npm run check` red at session start | Fix it first, as its own `fix(...)` commit |
| Push rejected (auth) | Ask the owner to run `gh auth login --web` in a terminal |
| Two different attempts failed | Stop, then send a problem report via `ask-the-human` |
| Context is running out | Update HANDOFF "Current state" and the intent bolt log, commit and push, then tell the owner to start a new session with the same kickoff prompt |
| A Phase B agent needs an engine/API change | Escalate. Opus-level changes need the owner's OK (ADR-0011) |
