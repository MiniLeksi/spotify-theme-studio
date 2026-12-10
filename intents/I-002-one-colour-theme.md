# I-002: Pick one colour and Spotify turns that colour, readably

- Status: todo
- Milestone: M1 (`v0.1.0`) · Phase: A (Opus)
- Related ADRs: 0004, 0005, 0006

## Intent
The first real version of the app: choose one colour, see Spotify look-alike preview update live, click Apply, and real
Spotify restarts in a matching, readable theme. This also lays the foundation every later intent builds on.

## Success looks like
- The owner picks a colour, clicks Apply, and Spotify restarts in that colour. Text is readable everywhere.

## Units

### U-01: Scaffold the app · Phase A · status: done
**Delivers:** Tauri 2 + React + TS + Vite project in the repo root. Vitest, ESLint (typescript-eslint, react-hooks), Prettier.
`npm run check` = lint + `tsc --noEmit` + vitest run + `cargo clippy -- -D warnings`. Folder layout as in `docs/reference/project-structure.md`.
**Acceptance criteria:**
- [x] `npm run dev` opens a window titled "Theme Studio". Evidence: process `theme-studio` with `MainWindowTitle : Theme Studio` (Get-Process, 2026-12-10); page rendering inside the window is proven by the U-08 system smoke test
- [x] `npm run check` is green, and fails when a test fails (prove it once). Evidence: green (exit 0); broken `App.test.tsx` → AssertionError, exit -1; broken `APP_TITLE` in lib.rs → `window_title_in_config_matches_app_title ... FAILED`, exit -1; restored → exit 0
- [x] `.gitignore` covers `node_modules/`, `dist/`, `src-tauri/target/`.
- [x] `npm test`, `npm run test:integration` and `npm run coverage` exist and run (one trivial test each). Coverage floors are configured (engine 95%, overall 80%). Evidence: `App > shows the app name as the main heading`, `app name > is the same in the UI, the window config and index.html`; coverage with a temporary untested `src/engine` file → `Coverage for lines (0%) does not meet "src/engine/**" threshold (95%)`, exit -1
- [x] `cargo test` runs as part of `npm run check`. Evidence: `tests::window_title_in_config_matches_app_title ... ok` and doc-test `APP_TITLE` inside the check output
**Docs:** `reference/commands.md` (confirm script names), `reference/project-structure.md`.

### U-08: Test harness for system, e2e and performance · Phase A · status: done
*Do this right after U-01, so every later unit is tested at every level (ADR-0012).*
**Delivers:** Playwright set up for `npm run test:e2e` (against the Vite UI with `src/adapters/fake.ts`); WebdriverIO + tauri-driver
(+ matching msedgedriver) for `npm run test:system` against the debug build; Vitest bench + budget assertions for `npm run test:perf`;
`npm run test:all`; and the fake spicetify in `tests/fixtures/fake-spicetify/` (records args to `calls.jsonl`, scripted results from `scenario.json`).
**Acceptance criteria:**
- [x] A smoke test passes at each level: the e2e test opens the UI and sees "Theme Studio"; the system test launches the built app window and reads its title; the perf test asserts a trivial budget. Evidence: `the app opens and shows "Theme Studio"` (Playwright, Edge); `Theme Studio window > opens with the title "Theme Studio" and draws its heading` (WebdriverIO, `webview2 158.0.4370.61`); `perf harness > passes a trivial budget…`; `npm run test:all` exit 0
- [x] Each level **fails when it should**: break the smoke test on purpose once, see red, restore it, record it in the bolt log. Evidence: bolt log U-08
- [x] The fake spicetify is proven by an integration test that spawns it and reads `calls.jsonl`. Evidence: `fake spicetify > records every call with its arguments, in order, in calls.jsonl` + 4 more (defaults, scripted failure, missing state dir, broken scenario)
- [x] If tauri-driver doesn't work on this Windows setup after two genuinely different attempts: write an ADR for the fallback (Rust integration harness + Playwright on the web UI) and continue. Not needed: tauri-driver 2.2.0 worked on the first attempt
**Docs:** `reference/testing.md` (confirm tools, versions, commands), `reference/commands.md`.

### U-09: Design prototypes for the owner to approve · Phase A · status: done
*Owner's request (owner-log 2026-12-10, preference P14). Done right after the I-001 spike, before any real UI is built.*
**Delivers:** `prototypes/` with static web pages the owner opens in the browser and picks from: 2–3 app layout/style directions
(colours, fonts, shapes, motion), the preview mock styles, the photo look options (blur levels, dim levels, image filters such as
grayscale, duotone, grain, saturation), and (added after the control-panel decision, ADR-0014) the **editor**: inspector on a clicked part,
the compare view (original | current | change) and the copy-a-part-between-templates preview. Each page shows labelled options side by side.
**Acceptance criteria:**
- [x] The owner has seen every prototype page (opened for them in the browser pane) and picked a direction for each topic (AskUserQuestion; answers in the owner log). Evidence: owner-log "Prototype picks" (6 answers; the owner also browsed the pages in the pane)
- [x] The chosen direction is written down in `docs/explanation/visual-design.md` (fonts, colours, spacing, motion, image filter presets) so U-06 and Phase B follow it.
- [x] Any image filter the owner wants that the theme format can't express yet becomes a planned change (I-004) rather than silently dropped. Evidence: all six filters listed in visual-design.md §3 and required by I-004 U-02; the format v1 `wallpaper.filter` field is a U-04 criterion

### U-02: Colour maths + contrast (TDD) · Phase A · status: done
**Delivers:** `src/engine/colour.ts` (hex ⇄ sRGB ⇄ linear ⇄ OKLab ⇄ OKLCH, gamut clamp) and `src/engine/contrast.ts`
(relative luminance, WCAG ratio, `enforceReadability(scheme) → {scheme, adjustments}`).
**Acceptance criteria:**
- [x] Round-trip tests: hex → OKLCH → hex stays stable within ±1 per channel for 1,000 random colours (seeded). Evidence: `hexToOklch > round-trips 1,000 seeded random colours to the same hex (±1 per channel)`
- [x] Known vectors: white/black ratio is 21, `#777777` on white is about 4.48. Evidence: `gives white on black the maximum ratio, 21`, `gives #777777 on white about 4.48…`; plus published OKLab values for white, black, red, green, blue
- [x] Every rule C1–C5 and every test vector in `reference/readability-rules.md` is a test. Evidence: `fixes a C1/C2/C3/C5 failure so every rule passes`, `explains the … fix`, `labelOn > always reaches 4.5:1 on any accent` (C4), rules table test. **Vectors 1–3 need `schemeFromSeed` → tests in U-03; vector 4 needs the wallpaper → A11** (recorded in readability-rules.md)

### U-03: Scheme generator · Phase A · status: done
**Delivers:** `src/engine/scheme.ts`: `schemeFromSeed(hex, mode) → Theme["colours"]`, using the role table, followed by readability enforcement.
**Acceptance criteria:**
- [x] For 200 seeded random seeds × {dark, light}, every output passes C1–C5 (property test). Evidence: `200 seeded random seeds, dark / deep | dark / rich | light / light: every scheme passes C1–C5`, plus the palette-rules edge seeds in both modes and readability-rules vectors 1–3
- [x] The role L/C table is copied into `reference/colour-roles.md`. Evidence: "Role table" section; test `ROLE_TABLE > has an entry for every role in every fill`

### U-04: Theme model + renderer · Phase A · status: done
**Delivers:** `src/engine/theme.ts` (type, validator, `schemaVersion` migration hook; **format v1 already carries `parts`, `fonts`, `icons` and wallpaper `filter` sections**
so Phase B never changes the format: ADR-0011, ADR-0014) and `src/engine/render.ts`
(`renderSpicetifyTheme(theme) → { colorIni, userCss }`; `color.ini` section = `theme.id`, hex without `#` if that's what Spicetify's format needs, as verified in the spike).
**Acceptance criteria:**
- [x] Snapshot test of the `color.ini` output for a fixed theme. Evidence: `color.ini > matches the reviewed snapshot for a fixed theme` (`__snapshots__/spotify-green.color.ini`, reviewed by eye: Deep greens, accent `1db954`)
- [x] The validator rejects a missing role, a bad hex or an unknown mode, with readable messages. Evidence: `parseTheme rejects broken themes… > a missing colour role / a bad hex / an unknown mode` + 33 more message cases
- [x] The validator accepts and round-trips `parts`, `fonts`, `icons` (empty and filled), and rejects unknown part/icon ids with readable messages. Evidence: `accepts and round-trips a minimal / full theme unchanged`, `an unknown part, naming it`, `an unknown icon, naming it`
- [x] `render.ts` emits the Encore **token bridge** proven in the spike (spike-findings finding 1); snapshot-tested. Evidence: `user.css > matches the reviewed snapshot`, `bridges Spotify's Encore tokens to the colour roles`
- [x] `render.ts` paints the album-art areas (lyrics, Now Playing card, entity/Home headers) in theme colours (owner choice, visual-design.md §2); snapshot-tested. Evidence: `paints the album-art areas in theme colours`; selectors exist in the recorded class list (`render-selectors.test.ts`). **Open:** the lyrics variables are `[inferred]`; checked on real Spotify at the M1 acceptance check (U-06)

### U-05: Spicetify adapter + theme store · Phase A · status: todo
**Delivers:** Rust commands `detect_environment` (Spotify desktop/store/missing + version, Spicetify present + version),
`write_theme_files` (atomic), `spicetify_apply(id)`, `spicetify_restore`, and `save_theme` / `list_themes` / `delete_theme` (in `%APPDATA%\ThemeStudio`).
TS wrappers in `src/adapters/`, returning `Result<T, AppError>` per `explanation/architecture.md`.
**Acceptance criteria:**
- [ ] Rust unit tests for path building and atomic write (temp dir).
- [ ] TS adapter tests with a mocked `invoke`.
- [ ] Manual: apply a generated theme to real Spotify. It works, and restore works. (Tell the owner Spotify will restart.)
- [ ] Spawned processes don't flash console windows (`CREATE_NO_WINDOW`).
- [ ] Test seams `THEME_STUDIO_SPICETIFY_BIN` and `THEME_STUDIO_DATA_DIR` are implemented. Rust integration tests cover apply/restore success **and** each scripted failure of the fake spicetify.
- [ ] A system test drives the built app: apply → the fake spicetify received `config … color_scheme <id>` then `apply`, and the files exist in the temp data dir.

### U-06: Minimal UI: One colour + preview + Apply · Phase A · status: todo
**Delivers:** App shell with the four tabs (only "One colour" active, the others show "coming soon"), a colour picker,
a Spotify look-alike preview driven by CSS variables named exactly like the `color.ini` roles, a dark/light toggle,
an Apply button with progress and result, and a status bar (Spotify ✓ / Spicetify ✓).
**Acceptance criteria:**
- [ ] Changing the colour updates the preview within 50 ms (no Apply needed).
- [ ] Apply → Spotify restarts themed. The success message is plain language.
- [ ] With Spicetify missing, the status bar explains what to do (ADR-0007).
- [ ] UI follows `docs/explanation/visual-design.md` ("Mixing desk", owner's pick) and the `frontend-distinctive-design` / `ui-design` skills.
- [ ] Playwright e2e: pick colour → preview changes → Apply → success message (fake adapters), plus the Spicetify-missing journey.
- [ ] Perf: preview repaint < 50 ms after a colour change (`test:perf`). `npm run test:all` green.
- [ ] Real-Spotify acceptance checklist (`reference/testing.md` §5) done with the owner's OK. Screenshots stored.
- [ ] **The owner confirms on their PC** (ask-the-human). Then tag `v0.1.0` and push the tag.

### U-07: Contracts for Phase B · Phase A · status: todo
**Delivers:** I-003, I-004 and I-005 units refined with exact function signatures, component names and file paths from the real code.
`HANDOFF.md` "Current state" and the "Phase B" section updated. ADRs added for anything decided during Phase A.
**Acceptance criteria:**
- [ ] A fresh Sonnet session could start Phase B from HANDOFF.md alone.

## Bolt log
| Date | Model | Units | Result | Commits |
|---|---|---|---|---|
| 2026-12-10 | Opus 5.5 (Phase A) | U-09 | Four prototype pages (app look, Spotify looks, photo looks, editor) served by `prototypes/serve.mjs`; owner picked all six topics. Bug found: "Original" filter dropped the blur because `blur(16px) none` is invalid CSS; fixed by composing one filter list, verified via computed styles of all 13 mocks. **Flagged exception:** prototype pages are throwaway (prototype mode, project-pipeline) and have no automated tests, so no regression test was written; the same composition rule is a required test in I-004 U-02. Review: inline, no blockers (serve.mjs only binds 127.0.0.1 and refuses paths outside its folder); should-fix found and fixed: a malformed URL escape crashed serve.mjs (now 404, checked) | 21e49ec |
| 2026-12-10 | Opus 5.5 (Phase A) | U-01 | Scaffold: newest versions (P7) except TypeScript 6.0.3, because typescript-eslint 8.75 supports `<6.1` only (environment.md). Layer rules from architecture.md are now lint errors (`no-restricted-imports`); proven with planted violations (engine→ui, engine→Tauri, ui→Tauri all flagged; one safe false alarm for a hypothetical engine sub-folder, documented in the rule). Strict CSP instead of the generated `null`. Evidence per criterion above. Gotchas found: PS 5.1 `Set-Content` adds a BOM (stripped from two files after the break-the-test proof); multi-line `git commit -m` with quotes breaks (use `-F`). Review: inline, no blockers; nit kept: Node types are visible to `src/ui` (harmless; the build would fail on real Node use) | 4479bf3 |
| 2026-12-10 | Opus 5.5 (Phase A) | U-08 | Harness for e2e (Playwright on installed Edge), system (WebdriverIO 10.2 + tauri-driver 2.2.0 + msedgedriver 158.0.4370.61, owner approved both downloads), perf (Vitest project `perf`, median-of-101 budgets, `PERF_MARGIN` validated), fake spicetify (Rust `.exe`, `calls.jsonl` + `scenario.json`), `test:all`. **Red proofs:** integration red before the fake was built (5 failed, spawn error) → green after; e2e with wrong heading → `Expected: "Theme Studio BROKEN"`, exit -1; perf with a 0.000001 ms budget → `1 failed`, exit -1; system with wrong heading → `✖ … 1 failing`, exit -1; all restored → `test:all` exit 0. The system test also closes U-01's open point (the page really draws inside the window, so the strict CSP doesn't block it). Gate mistakes caught by the gate itself: the system tsconfig inherited an `exclude` that hid its own files; Prettier walked the fake's `target/`; two number-in-template lint errors. Review: inline, no blockers. Should-fix done: the wdio config kills tauri-driver after each session, and no test processes were left running (checked). Nit kept: system tests rebuild the app each run (~30 s incremental), accepted for honesty (always tests the current code) | 3690d73 |
| 2026-12-10 | Opus 5.5 (Phase A) | U-02 | `random.ts` (seeded mulberry32), `roles.ts` (18 roles + plain names), `colour.ts` (hex/sRGB/OKLab/OKLCH, chroma-only gamut clamp), `contrast.ts` (WCAG ratio, `labelOn`, `checkReadability`, `enforceReadability(colours, mode)`). Test-first; expected values from published OKLab/WCAG numbers. **Bug found by the 300-scheme property test** (scheme 6): per-pair "away from the background" directions fought each other and never settled → direction now fixed by mode. `regression: settles when secondary text starts darker than the background`: green with fix → red with the old logic → green restored. **Mutation checks:** 6 planted bugs, 5 caught; the survivor exposed a dead branch ("moved and moved back" can't happen with one-way moves) → removed. Decisions: C5 tint checked at full strength (worst case); `enforceReadability` takes `mode` (signature differs from the plan's `enforceReadability(scheme)`; recorded here and in readability-rules.md); unfixable conflicts are returned in `unresolved`, never hidden. Coverage: 100 % lines/branches. Review: inline, no blockers; nit kept: `ROLE_LABELS` (owner-facing words) live in the engine because adjustment notes are stored in the theme file | 29fdc2b |
| 2026-12-10 | Opus 5.5 (Phase A) | U-03 | `scheme.ts`: `schemeFromSeed(seed, mode, fill = deep/light)` → `ReadabilityResult`; `ROLE_TABLE` for Deep (owner's default), Rich and Light, started from the approved prototype and extended to all 18 roles. Decision: `selected-row` is a dark accent tint (light in light mode), not "accent, lighter", so text stays readable on it (colour-roles.md updated). Measured with a probe: **0 of 3,000 random seeds need any readability adjustment** → now a test. **Mutation checks:** 4 planted bugs; 2 caught at once; "no surface chroma cap" survived → new test `keeps backgrounds calm for vivid seeds` kills it; "enforcement switched off" is an **equivalent mutant** (no input reaches the fixer because the table is readable on its own); enforcement stays as a net for future table edits and for hand-set colours in the part editor (I-006). Perf: `schemeFromSeed` dark and light under the 2 ms budget (`scheme generator budget`). Review: inline, no blockers | 79a0167 |
| 2026-12-10 | Opus 5.5 (Phase A) | U-04 | Format v1 decided in **ADR-0015** (self-contained designs, parts/fonts/icons/wallpaper sections, ids only grow, safe relative asset paths, hand-written validator, `migrateTheme` hook). `theme.ts`: `parseTheme` lists every problem in plain words (60 tests, one per message), keeps unknown fields, lowercases hex; `serialiseTheme` drops `builtIn`. Catalogues `parts.ts` (22 parts) and `icons.ts` (16 icons) created as format groundwork for I-006 U-01 and I-007 U-01. `render.ts`: color.ini (hex without "#", one section = theme id) + user.css (spike token bridge, all spike tokens present: checked by diffing against `spike/ThemeStudioSpike/user.css`; C4 label; album-art overrides; hashed class kept in a marked "Version-fragile" block). Recorded Spotify class list (1,481 names from Spicetify's css-map) + `render-selectors.test.ts` so a misspelt or renamed class fails a test. **Mutation checks:** 6 planted bugs (path check accepts anything, unknown fields dropped, unknown icons accepted, comment not sanitised, accent label always black, misspelt class), all 6 caught. **Coverage gate caught untested validator branches** (engine branches 82 % < 95 %) → 38 message tests added → 95.8 %, lines 100 %. Found in review and fixed: a design name with line breaks could add lines to color.ini → the validator rejects it and the renderer flattens it (test `a design name cannot add lines or sections to color.ini`). Perf: `parseTheme` and `renderSpicetifyTheme` under 1 ms. Review: inline, no blockers; nit kept: the test helper's CSS block finder is a simple regex (test-only, fails loudly on a miss). **Open:** lyrics variables and album-art selectors are `[inferred]`, to check on real Spotify at M1 | this commit |
