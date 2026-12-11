# I-006: Click any part of Spotify and restyle it

- Status: done (M2, `v0.2.0`, 2026-12-11); follow-up U-07 (force option) added at the owner's request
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

## Phase B contract (written by Phase A, I-002 U-07, 2026-12-11)
Exact signatures: [engine-api.md](../docs/reference/engine-api.md). Rules: [ADR-0011](../docs/adr/0011-two-phase-model-split.md), [ADR-0016](../docs/adr/0016-adapters-seam-and-fake-pcs.md), [ADR-0018](../docs/adr/0018-spotify-hooks-from-recorded-fixtures.md).
- **Use as is (frozen):** `PARTS`, `PART_IDS`, `PART_CATALOGUE[id].allows / .kind / .background / .minimum` (`src/engine/parts.ts`);
  `enforcePartReadability(theme.parts, theme.colours, theme.mode) → { parts, notes }` (`src/engine/partStyles.ts`), called on every edit, its `notes`
  shown and stored in `theme.adjustments`; `BUNDLED_FONTS`, `usedFonts(theme)` (`src/engine/fonts.ts`); `PartStyle`, `FontRef` (`src/engine/theme.ts`);
  `renderSpicetifyTheme(theme, { fonts })` (`src/engine/render.ts`), which throws a `RangeError` with a plain message over 1.5 MB or when a used font's file is missing.
- **The look-alike today:** `src/ui/SpotifyPreview.tsx` (`SpotifyPreview({ colours })`, painted only with `--spice-<role>` variables from `spiceVariables(colours)`).
  It has no part markers yet. U-03 adds `data-part="<PartId>"` to the element(s) standing for each part and a `parts` prop; the preview styles them
  from the `PartStyle` itself (the real selectors only exist in Spotify). Keep the one-colour perf budget (`tests/perf/preview.perf.test.tsx`, 16 ms).
- **The window today:** `src/ui/App.tsx` is one component (top strip with Templates / One colour / Photo, colour panel, preview, bottom strip).
  Split it into `src/ui/screens/*` as screens grow; all owner-facing words stay in `src/ui/messages.ts`.
- **Add (new adapter methods, each with a Rust command in `src-tauri/src/commands.rs`, the fake in `src/adapters/fake.ts`, and tests at every level):**
  `listWindowsFonts(): Promise<Result<string[], AppError>>`; `searchGoogleFonts(query: string)`; `downloadGoogleFont(family: string, weights: number[]): Promise<Result<FontRef, AppError>>`
  (saves under `assets/fonts/`); `readAsset(path: string): Promise<Result<string, AppError>>` returning a base64 data URI for `RenderAssets` (also used by I-004 and I-007).
  The 20 bundled font files must reach `assets/fonts/<id>.woff2` in the data folder (ADR-0017 suggests the Fontsource packages; decide with the tech-selection checklist).
  Network access happens in Rust only; the page's CSP stays as it is.

## Units

### U-01: Part catalogue + part styles in the renderer · Phase **A** · status: done
**Delivers:** `src/engine/parts.ts`: the catalogue `{ id, name, selectors, allows }` for ≥ 20 parts (the 22 ids and names already exist since I-002 U-04; add selectors and `allows`, never rename or remove an id: ADR-0015), using stable names (Spicetify css-map names,
Encore tokens, `Root__*`) only; `render.ts` turns `theme.parts` into CSS. Theme format v1 carries `parts` (I-002 U-04 designs it).
**Acceptance criteria:**
- [x] Every catalogue selector exists in the installed Spotify's patched CSS/css-map (an integration test against a recorded copy of the class list). Evidence: `part catalogue selectors > <part> uses only class names from the recorded Spotify 1.3.13.2972 list` (22 tests; fails on a misspelt class: checked) and `uses no hashed (version-fragile) class names`
- [x] Snapshot tests: font, size, weight, colour, radius, spacing, border, shadow, glow each render correctly for one part. Evidence: `part styles > matches the reviewed snapshot (every property on at least one part)` (`__snapshots__/spotify-green-parts.user.css`, reviewed by eye) + one test per kind (text, surface, button, icon)
- [x] A part colour override is re-checked against readability (C1/C2 against its background) and adjusted with a note. Evidence: `enforcePartReadability > lightens a too-dark song-title colour…`, `moves a surface colour (not the text)…`, property test `every part colour ends up readable (500 seeded random colours…)`; the renderer re-applies it (`makes an unreadable part colour readable before writing it`)

### U-02: Fonts in the renderer · Phase **A** · status: done
**Delivers:** `@font-face` rendering for embedded fonts (data URI, woff2), font fallbacks, and the bundled font list (~20 free fonts with licences recorded).
**Acceptance criteria:**
- [x] Snapshot test of the font-face block. `user.css` size budget respected (fonts subset or limited to the weights used). Evidence: `fonts > matches the reviewed snapshot of the font block` (`__snapshots__/fonts.user.css`, reviewed by eye); only fonts a switched-on part uses are embedded (`embeds each used font once…`, `a font used only by a switched-off part…`, `…cards… is not embedded`); hard 1.5 MB limit with a plain message (`refuses a design too big for Spotify, saying what to do`); perf `renders a theme with three embedded fonts in under 30 ms`. Bundled files will be latin subsets (bundled-assets.md)
- [x] Licence of every bundled font recorded in `docs/reference/bundled-assets.md`. Evidence: `docs/reference/bundled-assets.md > <font>: family, group, weights and licence match the code` (20 tests) + `fonts > only ships fonts whose licence allows bundling`. Licences are `[prior]` until the files are downloaded in U-04 and checked against their OFL.txt

### U-03: Inspector UI · Phase B · status: done
**Delivers:** `data-part` markers and a `parts` prop on `SpotifyPreview`; an inspector panel (suggested `src/ui/screens/Inspector.tsx`) that edits `theme.parts[id]`
through `enforcePartReadability`; the "Part editor" entry in the top strip.
**Acceptance criteria:**
- [x] Clicking a part in the preview selects it (outline + name); the inspector shows only the controls that part allows. Keyboard: a part list with the same selection. Evidence: `App.parts.test.tsx` → `selects the part that is clicked in the preview and outlines it`, `selects from the part list too`, `shows only the controls the selected part allows, for every part` (22 parts; goes red if the inspector ignores `allows`: checked); e2e `click a part → the inspector follows…`
- [x] Changes show in the preview within 50 ms (perf test). Evidence: `inspector.perf.test.tsx` (16 ms per change, jsdom) and e2e `a part change repaints within 50 ms (median of 15, real browser)`

### U-04: Fonts UI: bundled, Windows, Google · Phase B · status: done
**Acceptance criteria:**
- [x] Font picker lists bundled fonts, fonts installed on Windows, and a Google Fonts search; picking a Google font downloads it through the Rust shell into `%APPDATA%\ThemeStudio\assets\fonts\` (cached). Evidence: `App.fonts.test.tsx` (built-in, Windows, Google pick); Rust `google::tests::downloads_a_variable_font…`, `…static font…`; live check `live_google_search_and_download` (real Google, run with `--ignored`, passed); e2e `fonts: pick a built-in font, a Windows font and a searched Google font`; system `lists the fonts Windows has installed`
- [x] Offline: Google search shows a friendly "needs internet" message; bundled and Windows fonts still work. Evidence: `offline: Google search says it needs the internet…`, Rust `offline_with_no_saved_catalogue_says_offline`, `the_catalogue_is_kept_so_search_works_offline_afterwards`
- [x] Apply with a bundled and a Google font: the adapter reads each `usedFonts(theme)` file with `readAsset` and passes them as `RenderAssets.fonts`
  (system test with the fake spicetify: `user.css` holds both `@font-face` blocks). Evidence: `Apply reads every used font file and embeds one @font-face per font in user.css`; system `puts the 20 starter fonts in the data folder at start and reads one back as a data URI`
- [x] Each downloaded font's licence is recorded (Google Fonts metadata) and shown; non-redistributable licences are refused with a plain message. Evidence: Rust `refuses_fonts_that_are_not_open_unknown_or_oddly_named`, `refuses_a_file_from_another_host_or_not_a_font`; UI shows the licence note (`FONT_TEXT.licence`); a `google-<name>.licence.txt` is saved with each font

### U-05: Compare view · Phase B · status: done
**Acceptance criteria:**
- [x] Compare view switchable between the three prototype layouts (owner pick): close-up + big preview (default), three side by side, before/after slider. Evidence: `App.compare.test.tsx` → `starts as close-up…`, `side by side shows three different states…`, `the slider layout overlays Original Spotify (or the kept version)…`, `Keep change makes the kept version follow the change; Undo drops a change`
- [x] Playwright e2e: select part → change font → compare shows three different states. Evidence: e2e `compare: three layouts, and Keep / Undo…` (size change; font change is covered at unit level by `App.fonts.test.tsx` since the fake's font file is a stand-in) and `fonts: pick a built-in font…`

### U-06: Real-Spotify check + tutorial + M2 · Phase B · status: done
**Acceptance criteria:**
- [x] Real-Spotify acceptance checklist (`reference/testing.md` §5) done with the owner's OK. Evidence: two checks on 2026-12-11 (the first failed and led to the selector fix, see the bolt log); the second showed song titles in the chosen serif and purple, round player buttons purple, the big play button a clean green circle. Screenshots stay off the public repo; the owner's answers are in the owner log. Parts not covered by the owner's check (headings, tiles, lyrics, settings text, durations) stay `[inferred]` in `reference/parts.md`.
- [x] `docs/tutorials/restyle-a-part.md`. The owner confirmed M2 ("yes it works", dialog 2026-12-11). Tag `v0.2.0`.

### U-07: "Force" checkbox on every setting · Phase B · status: todo
**Delivers:** a checkbox per part setting group (and for the global font) that makes the part win over Spotify's own styling on everything it covers (selector plus all descendants, `!important`). Needs one optional field on a part style (`force`), recorded in ADR-0019.
**Acceptance criteria:**
- [ ] Ticking "Force" on Everything's font makes every element inside Spotify's window use it (render test + real-Spotify check).
- [ ] Unticked parts behave exactly as before (snapshots unchanged).

## Bolt log
| Date | Model | Units | Result | Commits |
|---|---|---|---|---|
| 2026-12-11 | Opus 5.5 (Phase A) | U-01 | Catalogue `PART_CATALOGUE` (22 parts: kind text/icon/button/surface, stable selectors from the recorded class list, allowed properties, background role, minimum 7/4.5/3). `partStyles.ts`: `enforcePartReadability` (text and icons move away from their background, surfaces away from their text, lightness only, notes) and `renderPartStyles` (section 8 of user.css; `!important`; text parts also style their children; only allowed properties; colours re-checked at write time). `search.ts`: the binary searches shared with the wallpaper fix. Font names are reduced to safe characters (letters, digits, spaces, `_ . ' + & -`) and escaped, so a crafted name cannot inject CSS (test). `docs/reference/parts.md` + `docs-parts.test.ts` keep the page and the code in step. Test data mistakes caught by their own tests (an impossible 7:1 example; a hand-worked expected string). **Mutation checks:** 8 planted bugs, all caught. Coverage 96.6 % engine branches. Review: inline, no blockers. **Open:** selectors are `[inferred]` until the M1 check on real Spotify (weakest: chips, play button) | this commit |
| 2026-12-11 | Opus 5.5 (Phase A) | U-02 | `fonts.ts`: `BUNDLED_FONTS` (20 OFL fonts: 12 sans, 4 serif, 3 mono, 1 display), `usedFonts` (only fonts a switched-on part that may change its font names), `renderFontFaces` (section 9 of user.css: @font-face with a strict base64 data URI check for WOFF2/WOFF/TTF/OTF, weight range, `font-display: block`), `cssFontName` moved here from partStyles. `render.ts`: `RenderAssets.fonts` and `USER_CSS_LIMIT` (1.5 MB, plain message). Windows fonts by name only. The U-01 tests switched to a Windows font (they used a bundled font without its file, which the new rule refuses). **Mutation checks:** 7 planted bugs; one survived (a font named by a part that cannot change fonts was embedded), so a test was added and seen red with the bug, green without. An unreachable fallback in the format lookup was removed (coverage). Review: inline, no blockers. **Open for M1:** whether `everything`'s font on `.Root__top-container *` touches any icon font Spotify still uses `[inferred]` not to | this commit |
| 2026-12-11 | Sonnet 5.5 (Phase B) | U-03 | `SpotifyPreview` now marks every part (`data-part`), is clickable with `onSelect`, and draws each part from its `PartStyle` (`partPreview.ts`, scale 0.8). New `screens/Inspector.tsx` (part list as radio group = keyboard route; controls only for `allows`; font control arrives with U-04). `design.withParts` applies `enforcePartReadability` and adds its notes. Preview grew (nav, search, chips, tiles, shelf heading, menu, lyrics, settings samples) so all 22 parts are visible. **Bug found:** the extra "Part editor" button made the top strip overflow on a 375 px window; the existing narrow-window e2e went red, `.sources{flex-wrap}` fixed it, green. Mutation: inspector ignoring `allows` → test red, restored → green. Font names in notes: none. **Review (inline):** no blockers. Nit: `Inspector.tsx` is long (repeated rows); split when more controls arrive. **Decision:** edits apply at once; the Keep/Undo pair belongs to the compare view (U-05) | this commit |
| 2026-12-11 | Sonnet 5.5 (Phase B) | U-04 | **Owner approved the downloads** (dialog): 20 Fontsource packages (5.3.x, dev only) and Rust `ureq` 3.6.0. Files collected by `npm run fonts:collect` into `src-tauri/assets/fonts/` (650 KB), embedded in the program, copied to the data folder at each start. New Rust: `fonts.rs` (bundled install, Windows list via `reg query`), `google.rs` (catalogue search with a saved copy, one-file download of the latin WOFF2, `isOpenSource` guard, host and file-type checks), `assets.rs` (`read_asset`: only `assets/`/`images/`, own base64), error kinds `offline` and `refused` (plain messages). TS: four new adapter methods + fake, `FontPicker`, preview @font-face for the window, Apply reads every used font file; a design the engine refuses (RangeError) now shows its own plain message. **Decisions:** Google fonts: variable font = one file with the whole weight range, static = one weight; licence = Google's `isOpenSource` flag + a note file. Four static bundled fonts ship weight 400 only (documented). **Bugs found by tests:** my own live test assumed Lobster ranks first in search (Lobster Two does); the system-test typings (wdio `expect` takes no message). **Mutation/red:** `docs-engine-api` test went red when the adapters changed, fixed with the docs. **Review (inline):** no blockers; nit: `FontPicker` could show each font in its own face. **Open:** none | this commit |
| 2026-12-11 | Sonnet 5.5 (Phase B) | U-05 | `screens/Compare.tsx`: close-up (three samples of the selected part drawn from each design + the big interactive preview), side by side (three scaled previews, only the change is clickable), slider (change under an overlay of Original or Kept version, `--cut` clip). App keeps `kept` and `parts`: **Keep change** / **Undo change**; Apply uses the change in progress. "Original Spotify" is approximated by the Spotify-green dark scheme without part styles (not a screenshot of the real Spotify). Visual check in the browser pane found the part list overlapping the part title and the font tabs clipped: fixed (flex:none, shorter tab names). Review: inline, no blockers | this commit |
| 2026-12-11 | Sonnet 5.5 (Phase B) | U-06 (check 1, failed) | Owner applied from the built app: "it doesnt apply correctly" (screenshot: the big play button on a pink square; song titles unchanged). **Root cause (read from the real Spotify interface code in Spicetify's extracted copy `[observed]`):** (1) `.main-playButton-PlayButton` is a plain wrapper `div`; the circle is the `button` inside it, so the colour filled the square; (2) 17 of 22 catalogue selectors named classes that Spicetify's css-map lists but Spotify no longer uses (e.g. song titles are now `main-trackList-rowMainContentTitle`, not `rowTitle`), so they matched nothing. The A11b test checked selectors against the css-map (`classes.txt`), which is a superset, so it could not see this. **Fix:** new fixtures `live-classes.txt` (names present in the interface code) and `encore-ids.txt` (`data-encore-id` values); catalogue rebuilt on live classes, `data-testid`s (round buttons, now-playing title, settings, entity header) and Encore ids (cards, chips, menu, list-row title, card title); the test now checks classes, testids and encore ids against the live recordings. **red → green → red → green:** 19 tests red with the old catalogue, green with the new, red again (19) with the old file restored, green again. Snapshot diff reviewed: selectors only. Still `[inferred]` until the re-check: `big-headings` (`h1`), `headings` (`h2`), `tile-titles`, `lyrics`, `settings-text`, `durations`. No engine API or file format change (selectors are catalogue data). | this commit |
