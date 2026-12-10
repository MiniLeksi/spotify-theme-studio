# I-006: Click any part of Spotify and restyle it

- Status: in-progress (U-01 done)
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

### U-01: Part catalogue + part styles in the renderer · Phase **A** · status: done
**Delivers:** `src/engine/parts.ts`: the catalogue `{ id, name, selectors, allows }` for ≥ 20 parts (the 22 ids and names already exist since I-002 U-04; add selectors and `allows`, never rename or remove an id: ADR-0015), using stable names (Spicetify css-map names,
Encore tokens, `Root__*`) only; `render.ts` turns `theme.parts` into CSS. Theme format v1 carries `parts` (I-002 U-04 designs it).
**Acceptance criteria:**
- [x] Every catalogue selector exists in the installed Spotify's patched CSS/css-map (an integration test against a recorded copy of the class list). Evidence: `part catalogue selectors > <part> uses only class names from the recorded Spotify 1.3.13.2972 list` (22 tests; fails on a misspelt class: checked) and `uses no hashed (version-fragile) class names`
- [x] Snapshot tests: font, size, weight, colour, radius, spacing, border, shadow, glow each render correctly for one part. Evidence: `part styles > matches the reviewed snapshot (every property on at least one part)` (`__snapshots__/spotify-green-parts.user.css`, reviewed by eye) + one test per kind (text, surface, button, icon)
- [x] A part colour override is re-checked against readability (C1/C2 against its background) and adjusted with a note. Evidence: `enforcePartReadability > lightens a too-dark song-title colour…`, `moves a surface colour (not the text)…`, property test `every part colour ends up readable (500 seeded random colours…)`; the renderer re-applies it (`makes an unreadable part colour readable before writing it`)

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
| 2026-12-11 | Opus 5.5 (Phase A) | U-01 | Catalogue `PART_CATALOGUE` (22 parts: kind text/icon/button/surface, stable selectors from the recorded class list, allowed properties, background role, minimum 7/4.5/3). `partStyles.ts`: `enforcePartReadability` (text and icons move away from their background, surfaces away from their text, lightness only, notes) and `renderPartStyles` (section 8 of user.css; `!important`; text parts also style their children; only allowed properties; colours re-checked at write time). `search.ts`: the binary searches shared with the wallpaper fix. Font names are reduced to safe characters (letters, digits, spaces, `_ . ' + & -`) and escaped, so a crafted name cannot inject CSS (test). `docs/reference/parts.md` + `docs-parts.test.ts` keep the page and the code in step. Test data mistakes caught by their own tests (an impossible 7:1 example; a hand-worked expected string). **Mutation checks:** 8 planted bugs, all caught. Coverage 96.6 % engine branches. Review: inline, no blockers. **Open:** selectors are `[inferred]` until the M1 check on real Spotify (weakest: chips, play button) | this commit |
