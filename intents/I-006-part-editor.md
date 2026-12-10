# I-006: Click any part of Spotify and restyle it

- Status: todo
- Milestone: M2 (`v0.2.0`) · Phase: engine A (Opus), UI B (Sonnet)
- Related ADRs: 0001, 0005, 0011, 0014

## Intent
The owner wants a design control panel, not just a colour picker (owner log 2026-12-10). They click a part in the Spotify preview (song titles,
artist names, headings, buttons, the player bar, settings text, lyrics…) and change its font, size, weight, colour, corner roundness, spacing,
borders, shadows and glow, while comparing the original Spotify, the current version and the change.

## Success looks like
- Click "song titles" in the preview, pick a Google font and a bigger size, see original | current | change side by side, Apply, and real Spotify shows it.
- Text stays readable whatever colour a part gets.

## Out of scope
- Moving or adding panels (layout), hiding parts (not chosen by the owner), letter-style extras (not chosen).
- Point-and-click inside real Spotify (ADR-0014 alternative).

## Units

### U-01: Part catalogue + part styles in the renderer · Phase **A** · status: todo
**Delivers:** `src/engine/parts.ts`: the catalogue `{ id, name, selectors, allows }` for ≥ 20 parts (the 22 ids and names already exist since I-002 U-04; add selectors and `allows`, never rename or remove an id: ADR-0015), using stable names (Spicetify css-map names,
Encore tokens, `Root__*`) only; `render.ts` turns `theme.parts` into CSS. Theme format v1 carries `parts` (I-002 U-04 designs it).
**Acceptance criteria:**
- [ ] Every catalogue selector exists in the installed Spotify's patched CSS/css-map (an integration test against a recorded copy of the class list).
- [ ] Snapshot tests: font, size, weight, colour, radius, spacing, border, shadow, glow each render correctly for one part.
- [ ] A part colour override is re-checked against readability (C1/C2 against its background) and adjusted with a note.

### U-02: Fonts in the renderer · Phase **A** · status: todo
**Delivers:** `@font-face` rendering for embedded fonts (data URI, woff2), font fallbacks, and the bundled font list (~20 free fonts with licences recorded).
**Acceptance criteria:**
- [ ] Snapshot test of the font-face block. `user.css` size budget respected (fonts subset or limited to the weights used).
- [ ] Licence of every bundled font recorded in `docs/reference/bundled-assets.md`.

### U-03: Inspector UI · Phase B · status: todo
**Acceptance criteria:**
- [ ] Clicking a part in the preview selects it (outline + name); the inspector shows only the controls that part allows. Keyboard: a part list with the same selection.
- [ ] Changes show in the preview within 50 ms (perf test).

### U-04: Fonts UI: bundled, Windows, Google · Phase B · status: todo
**Acceptance criteria:**
- [ ] Font picker lists bundled fonts, fonts installed on Windows, and a Google Fonts search; picking a Google font downloads it through the Rust shell into `%APPDATA%\ThemeStudio\assets\fonts\` (cached).
- [ ] Offline: Google search shows a friendly "needs internet" message; bundled and Windows fonts still work.

### U-05: Compare view · Phase B · status: todo
**Acceptance criteria:**
- [ ] Compare view switchable between the three prototype layouts (owner pick): close-up + big preview (default), three side by side, before/after slider.
- [ ] Playwright e2e: select part → change font → compare shows three different states.

### U-06: Real-Spotify check + tutorial + M2 · Phase B · status: todo
**Acceptance criteria:**
- [ ] Real-Spotify acceptance checklist (`reference/testing.md` §5) extended with one screenshot per part group; done with the owner's OK.
- [ ] `docs/tutorials/restyle-a-part.md`. The owner confirms M2. Tag `v0.2.0`.

## Bolt log
| Date | Model | Units | Result | Commits |
|---|---|---|---|---|
