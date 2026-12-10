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

### U-01: Scaffold the app · Phase A · status: todo
**Delivers:** Tauri 2 + React + TS + Vite project in the repo root. Vitest, ESLint (typescript-eslint, react-hooks), Prettier.
`npm run check` = lint + `tsc --noEmit` + vitest run + `cargo clippy -- -D warnings`. Folder layout as in `docs/reference/project-structure.md`.
**Acceptance criteria:**
- [ ] `npm run dev` opens a window titled "Theme Studio".
- [ ] `npm run check` is green, and fails when a test fails (prove it once).
- [ ] `.gitignore` covers `node_modules/`, `dist/`, `src-tauri/target/`.
**Docs:** `reference/commands.md` (confirm script names), `reference/project-structure.md`.

### U-02: Colour maths + contrast (TDD) · Phase A · status: todo
**Delivers:** `src/engine/colour.ts` (hex ⇄ sRGB ⇄ linear ⇄ OKLab ⇄ OKLCH, gamut clamp) and `src/engine/contrast.ts`
(relative luminance, WCAG ratio, `enforceReadability(scheme) → {scheme, adjustments}`).
**Acceptance criteria:**
- [ ] Round-trip tests: hex → OKLCH → hex stays stable within ±1 per channel for 1,000 random colours (seeded).
- [ ] Known vectors: white/black ratio is 21, `#777777` on white is about 4.48.
- [ ] Every rule C1–C5 and every test vector in `reference/readability-rules.md` is a test.

### U-03: Scheme generator · Phase A · status: todo
**Delivers:** `src/engine/scheme.ts`: `schemeFromSeed(hex, mode) → Theme["colours"]`, using the role table, followed by readability enforcement.
**Acceptance criteria:**
- [ ] For 200 seeded random seeds × {dark, light}, every output passes C1–C5 (property test).
- [ ] The role L/C table is copied into `reference/colour-roles.md`.

### U-04: Theme model + renderer · Phase A · status: todo
**Delivers:** `src/engine/theme.ts` (type, validator, `schemaVersion` migration hook) and `src/engine/render.ts`
(`renderSpicetifyTheme(theme) → { colorIni, userCss }`; `color.ini` section = `theme.id`, hex without `#` if that's what Spicetify's format needs, as verified in the spike).
**Acceptance criteria:**
- [ ] Snapshot test of the `color.ini` output for a fixed theme.
- [ ] The validator rejects a missing role, a bad hex or an unknown mode, with readable messages.

### U-05: Spicetify adapter + theme store · Phase A · status: todo
**Delivers:** Rust commands `detect_environment` (Spotify desktop/store/missing + version, Spicetify present + version),
`write_theme_files` (atomic), `spicetify_apply(id)`, `spicetify_restore`, and `save_theme` / `list_themes` / `delete_theme` (in `%APPDATA%\ThemeStudio`).
TS wrappers in `src/adapters/`, returning `Result<T, AppError>` per `explanation/architecture.md`.
**Acceptance criteria:**
- [ ] Rust unit tests for path building and atomic write (temp dir).
- [ ] TS adapter tests with a mocked `invoke`.
- [ ] Manual: apply a generated theme to real Spotify. It works, and restore works. (Tell the owner Spotify will restart.)
- [ ] Spawned processes don't flash console windows (`CREATE_NO_WINDOW`).

### U-06: Minimal UI: One colour + preview + Apply · Phase A · status: todo
**Delivers:** App shell with the four tabs (only "One colour" active, the others show "coming soon"), a colour picker,
a Spotify look-alike preview driven by CSS variables named exactly like the `color.ini` roles, a dark/light toggle,
an Apply button with progress and result, and a status bar (Spotify ✓ / Spicetify ✓).
**Acceptance criteria:**
- [ ] Changing the colour updates the preview within 50 ms (no Apply needed).
- [ ] Apply → Spotify restarts themed. The success message is plain language.
- [ ] With Spicetify missing, the status bar explains what to do (ADR-0007).
- [ ] UI follows the `frontend-distinctive-design` / `ui-design` skills: it must not look like a template.
- [ ] **The owner confirms on their PC** (ask-the-human). Then tag `v0.1.0` and push the tag.

### U-07: Contracts for Phase B · Phase A · status: todo
**Delivers:** I-003, I-004 and I-005 units refined with exact function signatures, component names and file paths from the real code.
`HANDOFF.md` "Current state" and the "Phase B" section updated. ADRs added for anything decided during Phase A.
**Acceptance criteria:**
- [ ] A fresh Sonnet session could start Phase B from HANDOFF.md alone.

## Bolt log
| Date | Model | Units | Result | Commits |
|---|---|---|---|---|
