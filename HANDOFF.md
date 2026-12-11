# HANDOFF: start here (every session)

This is the entry point for every new Claude session on Theme Studio. Read it fully, then `CLAUDE.md` (all rules),
`owner-log/preferences.md`, the newest `owner-log/<date>.md`, and `intents/README.md`.

---

## 1. Current state  *(update at the end of every session)*

**As of 2026-12-11 (latest): Home page and My designs are done (I-009 U-01, U-02 = I-003 U-03).** The app opens on Home; designs can be saved, applied, edited, renamed, deleted; Home offers "Apply again". Next: I-009 U-03 favourites, then I-003 templates (U-01, U-02, U-04, U-05).

**As of 2026-12-11 (earlier, Phase B, Sonnet): I-008 U-01 to U-05 are done** (responsive window and tests, Settings with 5 app themes + text size + font + welcome and sounds switches, own title bar, gothic "Hi Johnny", duck quack and surprise sounds). Not yet checked by the owner: how the sounds sound, and the title bar / welcome in the real built app (system tests pass).
*Left of the plan, in order:* I-008 U-06 logo (needs the owner's picture), U-07 Spotify launcher icon (needs the owner's OK), U-08 name pick; then **I-009 + M3** (Home page, My designs / Save as, favourites, I-003 templates, tag v0.3.0); then M4 photo (v0.4.0), M5 icons/logo (v0.5.0), M6 safety/recovery and release (v1.0.0). Every download/install asks the owner first (P19).

**As of 2026-12-11 (Phase B, Sonnet): M2 is DONE and tagged `v0.2.0`; the "force" checkbox is built (I-006 U-07, commit 4f3f4f0).**
*For the owner, in plain words:* the part editor works on real Spotify (you checked it). Every part now has a "Force" tick box that makes your choice beat Spotify's own styling; the global font has it too. You checked "Force" on real Spotify and the global font reached everything in the window. Your big wish list (resizable window, Settings, gothic themes, custom title bar, "Hi Johnny", sounds, Spotify launcher icon) is planned as I-008; the logo prompt and name ideas are in the chat.
*For the next session:* next is I-008 / M3 (B5-B9, I-003 templates), in the order of section 5. Rules: ask before any download or install (P19); never touch the engine API, file format or ADRs without asking (ADR-0011; ADR-0019 was owner-requested). Open question: the Spotify launcher icon needs your OK first (it changes Spotify through Spicetify).

**As of 2026-12-11 ~05:10: ✅ PHASE A FINISHED. Phase B ready — waiting for the owner's go-ahead; switch the model to Sonnet.**
Do **not** start Phase B until the owner says so (P18). When they do: new session, model **Sonnet**, paste the §5 kickoff prompt.

*For the owner, in plain words:* Phase A is complete. Version 0.1.0 is saved on GitHub. The app does one thing fully: pick a colour → Apply → Spotify
changes colour. Everything else (part editor, templates, photos, icons, safety) has its engine built and tested and a detailed plan for Phase B.
Overnight I also fixed a test that failed only sometimes (it sometimes ran before the app window had finished loading).
Spotify was not touched or restarted: it still has your design. No questions are waiting for you.

**Phase A exit gate, every item checked (evidence in the I-002 bolt log):**
- ✅ `npm run test:all` green, twice in a row (unit 282, integration 134, Rust 28 + 10 + 5, e2e 7, system 10, perf 13).
- ✅ Coverage floors met: all files 99.0 % statements / 97.1 % branches; `src/engine` 99.0 % / 96.8 % (floors 80 % and 95 %).
- ✅ Real-Spotify acceptance checklist done (I-002 U-06) · ✅ M1 confirmed by the owner on real Spotify (owner log 01:35).
- ✅ `v0.1.0` tagged and pushed (`refs/tags/v0.1.0` → d0ee645 on GitHub).
- ✅ Engine public API documented: `docs/reference/engine-api.md`, kept in step by `tests/integration/docs-engine-api.test.ts`.
- ✅ Spotify left working: running, `current_theme = ThemeStudio`, `color_scheme = one-colour-1e1183-da00`, theme files unchanged since 01:32.
- ✅ This section says "Phase B ready".

**As of 2026-12-11 ~02:30, owner asleep:** A15 part 2 is scheduled for 04:41 in the same Claude session (if the PC is awake). Until the owner wakes up:
**never ring the PC or the phone** (no AskUserQuestion, no push: P16); Spotify may be restarted without asking (P17); stop when Phase A is finished, **do not start Phase B** (P18).
Anything that needs the owner goes into this section as a question for the morning.

**As of 2026-12-11 ~02:15, A15 half done, paused by the owner ("finish that refine.. and stop for now"):**
- ✅ A15 part 1 pushed: exact Phase B contracts in I-003/I-004/I-005/I-006/I-007 ("Phase B contract" sections), ADR-0016 (adapters seam + fakes), ADR-0017 (window fonts), ADR-0018 (Spotify hooks from recorded fixtures), `docs/reference/engine-api.md` with a test that keeps it in step with the code.
- ▶ **A15 part 2 waits for the owner's go-ahead:** rewrite §5 below to the ADR-0014 order (I-006 M2 → I-003 M3 → I-004 M4 → I-007 M5 → I-005 M6 `v1.0.0`), README status, run `npm run coverage` and check every Phase A exit-gate item with evidence, then set this section to "Phase B ready". Not Phase B ready yet.

**As of 2026-12-11 ~02:00, A14 done (Claude Opus 5.5, new session):**
- ✅ `v0.1.0` tagged on d0ee645 and pushed, after `npm run test:all` exit 0 with a fresh build. Next: A15 (Phase B prep, exit gate).
- Found and fixed before tagging (d0ee645): the system tests used to pass against an old copy of the app when its build failed (the owner's open Theme Studio window locked the program file). Now a failed build stops the run, and the tests build into their own folder.
- Spotify untouched this session: still themed `one-colour-1e1183-da00`.

**As of 2026-12-11 ~01:40, Phase A paused by the owner after A13 (Claude Opus 5.5):**
- ✅ A13 done and pushed: the Mixing-desk window (One colour, live preview, Dark/Light, Apply, status bar); M1 checked on real Spotify by the owner, two gaps fixed (player-bar play button, lyrics background), owner signed off ("for now i think A13 is good").
- ▶ **Owner, ~02:00: "open new session, continue working on phase A, ask if anything comes up".** Next: A14 (tag `v0.1.0`), then A15 (Phase B prep) and the Phase A exit gate.
- Spotify: **themed with the owner's design** `one-colour-1e1183-da00` (applied by the owner from the built app at 01:32), working. Spicetify config: `current_theme = ThemeStudio`, `color_scheme = one-colour-1e1183-da00`.
- Screenshots of real Spotify are not stored (Claude may not capture Spotify; public repo). Evidence is the owner's answers in `owner-log/2026-12-11.md`.

**As of 2026-12-11 ~00:50, Phase A in progress (Claude Opus 5.5, resumed automatically at 23:40):**
- ✅ Done and pushed: A0–A12 (spike, prototypes, scaffold, test harness, colour maths, scheme, theme format v1 + renderer, photo palette, wallpaper + rule C6, parts catalogue + part styles, embedded fonts, icons, Rust commands + TS adapters, real apply/restore checked with the owner).
- Spotify: restored and running normally (A12 real check 2026-12-11 ~00:42: applied Spotify green, owner said it looked fine, then `spicetify restore`). Spicetify config: `current_theme = ThemeStudio`, `color_scheme = spotify-green-1a2b` (not applied).
**As of 2026-12-10, end of the planning + environment session (Claude Opus 5.5):**
- ✅ Design agreed with the owner → `docs/explanation/design.md`. 12 ADRs in `docs/adr/`. 5 intents in `intents/`.
- ✅ Docs skeleton (Diátaxis) is complete for everything that exists. Tutorials are scheduled for Phase B.
- ✅ Owner log started (`owner-log/`), with every owner message from the planning session.
- ✅ Tools installed and verified: Git 2.56, GitHub CLI 2.106, Node 26.15, Rust 1.100 (MSVC), VS 2022 C++ Build Tools.
- ✅ Project-local `.claude/`: 5 skills, a `reviewer` agent, 4 hook scripts (all pipe-tested; toast and ring verified on the PC).
- ✅ Git repo on `main`, pushed to the **public** GitHub repo https://github.com/MiniLeksi/spotify-theme-studio (owner chose public).
- ✅ The owner **switched to desktop Spotify** and **installed `.claude/settings.json`** (identical to the template). I-001 U-01 is done.
- ✅ **Testing rule added** (owner's request): five test levels, never assume, red → green → red → green regressions.
  See ADR-0012, `docs/reference/testing.md`, CLAUDE.md §4a, and the new unit I-002 U-08.
- ✅ Leftover planning changes committed and pushed after the owner restarted the Claude app (hooks now run).
  (the Claude app predates the Git install, so the hooks reported "Git Bash wasn't found" and safely blocked everything). **Step A0 commits them.**
- ⚠️ If the hooks still say "Git Bash wasn't found", the owner must **fully quit and reopen the Claude app** (tray icon → Quit). Then start again.
- ❌ No application code exists yet. Spicetify is not installed.

**Next:** Phase A, Claude **Opus**, starting with A0.

---

## 2. Owner: before starting Phase A

1. ✅ *Done 2026-12-10:* switch Spotify to the desktop version (`docs/how-to/switch-to-desktop-spotify.md`).
2. ✅ *Done 2026-12-10:* turn on the project hooks (alerts, ringtone, git safety, diary reminder). For a fresh machine:
   ```powershell
   Copy-Item "C:\Users\GLOBAL\Music\spotify customizer\docs\reference\claude-settings.template.json" "C:\Users\GLOBAL\Music\spotify customizer\.claude\settings.json"
   ```
3. **Fully quit and reopen the Claude app once** (tray icon → Quit), so it sees the newly installed Git. Without this, the safety hook blocks every command.
4. Optional, so the ring reaches your phone: in the Claude app, turn on **Remote Control** for the session.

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
Never assume code works: test every unit at every level it touches (unit, integration, system, end-to-end, performance)
using my testing skills (tdd, website-testing, debugging-protocol, verification-gates), and fix every bug with a
red-green-red-green regression test (ADR-0012, docs/reference/testing.md).
I am not a software engineer: decide technical questions yourself and record them; ask me only via AskUserQuestion.
Log anything I say in owner-log. Stop at the Phase A exit gate and update HANDOFF.md for Phase B.
```

### Plan (in order; each line is one unit = one commit unless noted)

| # | Unit | What happens | Owner needed? |
|---|---|---|---|
| A0 | (pre-flight) | ✅ **Done 2026-12-10** (Phase A session: tools re-checked, Spotify 1.3.13.2972 recorded, ring test answered by the owner messaging). **(b) already done 2026-12-10 (leftovers committed and pushed)**. **(a)** If a shell command fails with "Git Bash wasn't found", ask the owner to fully quit and reopen the Claude app (§2.3), then stop. **(b)** `git status`: commit the planning session's leftovers as separate commits: `chore(claude): add project hooks settings` (`.claude/settings.json`); `docs(adr): add testing strategy ADR-0012 and testing reference` (ADR, `reference/testing.md`, the how-to, commands, architecture seams, indexes); `docs: require testing at every level in rules and workflow` (CLAUDE.md, AGENTS.md, workflow skill, reviewer); `docs(intents): add test harness unit and mark Spotify switch done` (intents, risks, environment); `docs(owner-log): log testing rule and Spotify switch`; `docs(handoff): update state after owner setup`. Push. **(c)** Ring test: one AskUserQuestion ("Did your PC ring?"). **(d)** Re-check tool versions and Spotify (`Get-AppxPackage *Spotify*` empty; record the Spotify version in `docs/reference/environment.md`) | yes (restart if needed, ring test) |
| A1 | I-001 U-01 | ✅ Already done by the owner. A0(d) re-confirms it with commands | — |
| A2 | I-001 U-02 | Install Spicetify (show the command, get the OK), `spicetify backup apply` | yes (OK + Spotify restart) |
| A3 | I-001 U-03 | Garish test `color.ini`, apply, screenshot every screen, write `docs/explanation/spike-findings.md`, fix `colour-roles.md` | maybe (screenshots) |
| A4 | I-001 U-04 | Wallpaper spike: data-URI photo behind translucent panels; record the selectors | — |
| A5 | I-001 U-05 | `spicetify restore`, owner confirms music plays, commit `spike/` | yes |
| A5b | I-002 U-09 | ✅ **Design prototypes** (owner request): web pages with layout/style, colour, font, blur, dim and photo-filter options, plus the editor (inspector, compare view, copy-a-part); the owner picks; write `docs/explanation/visual-design.md`. Serve with `node prototypes/serve.mjs` (launch config "prototypes") | yes (approvals) |
| A6 | I-002 U-01 | ✅ Scaffold Tauri 2 + React + TS + Vite + Vitest + ESLint + Prettier; `npm run check` incl. clippy + cargo test; unit + integration + coverage scripts | — |
| A6b | I-002 U-08 | ✅ **Test harness:** Playwright (e2e), WebdriverIO + tauri-driver (system), Vitest bench (perf), fake spicetify, `test:all`. Smoke test per level, each proven to fail when broken | — |
| A7 | I-002 U-02 | ✅ `colour.ts` + `contrast.ts`, test-first | — |
| A8 | I-002 U-03 | ✅ `scheme.ts` + property tests. Copy the role table into the reference docs | — |
| A9 | I-002 U-04 | ✅ `theme.ts` (schema/validator, **format v1 with parts, fonts, icons, wallpaper filter**: ADR-0014) + `render.ts` (color.ini/user.css incl. the Encore token bridge) with snapshots | — |
| A10 | I-004 U-01 | ✅ `extract.ts`, photo palette (deterministic k-means in OKLab) + `schemeFromPhoto` | — |
| A11 | I-004 U-02 | ✅ Wallpaper CSS renderer + rule C6 | — |
| A11b | I-006 U-01 | ✅ Part catalogue (`parts.ts`, ≥ 20 parts, stable selectors only) + part styles in `render.ts` | — |
| A11c | I-006 U-02 | ✅ Fonts in the renderer (`@font-face` data URIs) + bundled font list with licences | — |
| A11d | I-007 U-01 | ✅ Icon catalogue + icon rendering (mask/background data URIs) | — |
| A12 | I-002 U-05 | ✅ Rust commands + TS adapters: detect env, write files atomically, apply, restore, theme store | yes (Spotify restart for the manual test) |
| A13 | I-002 U-06 | Minimal distinctive UI: One-colour tab, live preview, dark/light, Apply, status bar | yes (**M1 sign-off**) |
| A14 | (milestone) | ✅ **Done 2026-12-11:** `v0.1.0` ("M1: one colour end-to-end") on d0ee645, pushed. The pre-tag `test:all` exposed a harness bug (system tests passed against an old exe when the build failed), fixed first in d0ee645 | — |
| A15 | I-002 U-07 | ✅ **Done 2026-12-11:** "Phase B contract" in every open intent, ADR-0016…0018, `docs/reference/engine-api.md` (+ docs test), §5 below rewritten to the ADR-0014 order, README status, exit gate checked (§1) | — |

**Phase A exit gate** (all of these must be true; state them in the final HANDOFF update):
`npm run test:all` green (unit, integration, system, e2e, perf) · coverage floors met · real-Spotify acceptance checklist done · M1 confirmed by the owner on real Spotify · `v0.1.0` tagged and pushed · the engine's public API
documented in reference docs · Spotify left working · HANDOFF "Current state" says "Phase B ready".

---

## 5. Phase B: Claude **Sonnet** (features on a stable core)

**Start only when HANDOFF "Current state" says "Phase B ready" _and_ the owner says to start** (preference P18: phases start only on the owner's word).
Milestone order from [ADR-0014](docs/adr/0014-design-control-panel.md): I-006 part editor (M2) → I-003 templates & mixing (M3) → I-004 photo (M4) → I-007 icons & logo (M5) → I-005 safety (M6, `v1.0.0`).

**Before writing any code, read:** [`docs/reference/engine-api.md`](docs/reference/engine-api.md) (every engine and adapter function, and what Phase B may and may not change)
and the **"Phase B contract"** section at the top of the intent you are working on (what to use as is, what to add, with exact names and paths).
Decisions already made for you: [ADR-0015](docs/adr/0015-theme-file-format-v1.md) (file format), [ADR-0016](docs/adr/0016-adapters-seam-and-fake-pcs.md) (how the UI reaches the PC),
[ADR-0017](docs/adr/0017-window-fonts-from-fontsource.md) (window fonts), [ADR-0018](docs/adr/0018-spotify-hooks-from-recorded-fixtures.md) (how CSS may target Spotify).
**Never ring the owner while they sleep** (P16): when they say they are away for the night, no AskUserQuestion and no push; write questions into "Current state".

### Kickoff prompt (paste as-is)
```
You are the Phase B (Sonnet) implementer for Theme Studio. Read HANDOFF.md, CLAUDE.md, owner-log/preferences.md,
the newest owner-log entry and intents/README.md, then load the theme-studio-workflow skill and follow it.
Work through the Phase B plan in HANDOFF.md section 5 in order, one unit at a time, one commit per unit, pushing after each.
Do not change the engine's public API, the theme file format or any ADR without asking me first (ADR-0011).
Never assume code works: test every unit at every level it touches (unit, integration, system, end-to-end, performance)
using my testing skills (tdd, website-testing, debugging-protocol, verification-gates), and fix every bug with a
red-green-red-green regression test (ADR-0012, docs/reference/testing.md).
I am not a software engineer: decide technical questions yourself and record them; ask me only via AskUserQuestion.
Never ring my PC or phone while I'm asleep: then write questions into HANDOFF "Current state" instead.
Log anything I say in owner-log. Finish with the v1.0.0 release and a final HANDOFF update.
```

### Plan (in order)

| # | Unit | What happens | Owner needed? |
|---|---|---|---|
Each row is one unit = one commit. "Contract" = the "Phase B contract" section of that intent file.

| # | Unit | What happens | Contract / API | Owner needed? |
|---|---|---|---|---|
| **M2** | | **Part editor** ([I-006](intents/I-006-part-editor.md)) | | |
| B1 | I-006 U-03 | Inspector: click a part in the preview (`data-part` markers on `SpotifyPreview`), edit only what `PART_CATALOGUE[id].allows`, readability via `enforcePartReadability` | [I-006 contract](intents/I-006-part-editor.md#phase-b-contract-written-by-phase-a-i-002-u-07-2026-12-11), `parts.ts`, `partStyles.ts` | — |
| B2 | I-006 U-04 | Fonts UI: bundled (ship the 20 files), Windows, Google (download in Rust); new adapters `listWindowsFonts`, `searchGoogleFonts`, `downloadGoogleFont`, `readAsset` | same, `fonts.ts`, `RenderAssets.fonts` | yes (approve font file downloads, P7) |
| B3 | I-006 U-05 | Compare view (close-up + preview default, three side by side, before/after slider) | same | — |
| B4 | I-006 U-06 | Real-Spotify check per part group, tutorial `restyle-a-part.md` → **M2 sign-off** → tag `v0.2.0` | `reference/testing.md` §5 | yes (Spotify restart, sign-off) |
| **M3** | | **Templates, My designs, mixing** ([I-003](intents/I-003-templates-and-saved-themes.md)) | | |
| B5 | I-003 U-01 | New `src/engine/templates.ts`: `TEMPLATES`, `templateById`; 8 full designs with zero readability adjustments | [I-003 contract](intents/I-003-templates-and-saved-themes.md#phase-b-contract-written-by-phase-a-i-002-u-07-2026-12-11), `schemeFromColours` | — |
| B6 | I-003 U-02 | Templates gallery tab (mini previews, keyboard) | same | — |
| B7 | I-003 U-03 | Save / rename / delete with a 5 s undo, My designs tab, damaged files shown as damaged | `saveDesign` / `listDesigns` / `deleteDesign`, `parseTheme`, `serialiseTheme` | — |
| B8 | I-003 U-04 | Mix and match: new `src/engine/mix.ts` (`applyTemplateLayer`, `copyPartStyle`, `switchOffPart`) and its UI | same, `PartStyle.off` / `.from` | — |
| B9 | I-003 U-05 | Tutorial `first-theme.md` → **M3 sign-off** → tag `v0.3.0` | | yes |
| **M4** | | **Photo** ([I-004](intents/I-004-photo-theme.md)) | | |
| B10 | I-004 U-03 | Photo tab: drag-drop + picker, canvas downscale, swatches, accent pick; new adapter `saveImage` → `images/<sha256>.jpg` | [I-004 contract](intents/I-004-photo-theme.md#phase-b-contract-written-by-phase-a-i-002-u-07-2026-12-11), `extractPalette`, `schemeFromPhoto` | — |
| B11 | I-004 U-04 | Wallpaper toggle, blur / darken sliders, the five looks + grain; JPEG ≤ 1920 px; slider shows C6's `fix.dim`; "too big" message | `enforceWallpaperReadability`, `photoFilterCss`, `USER_CSS_LIMIT` | — |
| B12 | I-004 U-05 | Tutorial `photo-theme.md` → **M4 sign-off** → tag `v0.4.0` | | yes |
| **M5** | | **Icons and logo** ([I-007](intents/I-007-icons-and-logo.md)) | | |
| B13 | I-007 U-02 | ≥ 3 built-in icon packs (licences recorded) | [I-007 contract](intents/I-007-icons-and-logo.md#phase-b-contract-written-by-phase-a-i-002-u-07-2026-12-11), `ICON_CATALOGUE`, `IconRef` | maybe (approve pack downloads) |
| B14 | I-007 U-03 | Upload (new engine `sanitiseSvg`) + online icon search; new adapters `saveIconFile`, `searchIcons` | same | — |
| B15 | I-007 U-04 | Desktop shortcut icon (Theme Studio-made shortcuts only; Spotify.exe untouched, hash-checked) | same | maybe |
| B16 | I-007 U-05 | Tutorial `change-icons.md`, real-Spotify check → **M5 sign-off** → tag `v0.5.0` | | yes |
| **M6** | | **Never stuck** ([I-005](intents/I-005-safety-and-recovery.md)) | | |
| B17 | I-005 U-01 | "Spotify updated, re-apply" banner; Rust records `last-apply.json`, new adapter `readLastApply` | [I-005 contract](intents/I-005-safety-and-recovery.md#phase-b-contract-written-by-phase-a-i-002-u-07-2026-12-11), `detectEnvironment` | — |
| B18 | I-005 U-02 | Restore original Spotify button (confirm first: it restarts Spotify) | `restoreSpotify` | — |
| B19 | I-005 U-03 | Plain-language errors on every new screen (the per-kind test already exists) | `ERROR_MESSAGES` | — |
| B20 | I-005 U-04 | Environment guide screen (Store Spotify / no Spotify / Spicetify missing) | `statusLines`, `?pc=` fake PCs | — |
| B21 | I-005 U-05 | `npm run build`, owner installs it → **M6 sign-off** → tag `v1.0.0`, README status "v1.0.0 released" | | yes |

**Before each milestone tag in Phase B:** `npm run test:all` green, coverage floors met, real-Spotify acceptance checklist done with the owner's OK.

**Phase B exit gate:** all intents `done` · `npm run test:all` green · `v1.0.0` tagged and pushed · every tutorial written · the owner uses the installed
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
