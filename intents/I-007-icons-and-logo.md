---
done: true
---
# I-007: My own icons and logo in Spotify

- Status: **done** 2026-12-12 (the owner signed off version 1.0 on 2026-12-12). Before that: in-progress (U-01 to U-04 done; U-05 waits for the owner's real-Spotify check)
- Milestone: M5 (`v0.5.0`) · Phase: engine A (Opus), UI + adapters B (Sonnet)
- Related ADRs: 0001, 0011, 0014

## Intent
The owner wants to change Spotify's buttons (play, heart, shuffle…), the Spotify logo, and the desktop icon (owner log 2026-12-10), choosing from
icon packs, their own pictures, or a search in a free online icon library, all inside the app.

## Success looks like
- Pick the "Rounded" pack: every main button in Spotify changes style. Replace just the play button with an uploaded picture. Change the desktop shortcut icon.

## Out of scope
- Modifying Spotify.exe or any file under `%APPDATA%\Spotify` (ADR-0001). The running window's taskbar icon changes only as far as a pinned/desktop shortcut allows.

## Phase B contract (written by Phase A, I-002 U-07, 2026-12-11)
Exact signatures: [engine-api.md](../docs/reference/engine-api.md). Rules: [ADR-0001](../docs/adr/0001-build-on-spicetify.md), [ADR-0016](../docs/adr/0016-adapters-seam-and-fake-pcs.md), [ADR-0018](../docs/adr/0018-spotify-hooks-from-recorded-fixtures.md).
- **Use as is (frozen):** `ICONS`, `ICON_IDS`, `ICON_CATALOGUE` (`src/engine/icons.ts`; `now-playing-view` has no selectors on Spotify 1.3.13, so the UI
  shows it as "not available on this Spotify"); `IconRef` `{ asset: 'pack:<pack>/<icon>' | 'assets/…'; mode: 'mask' | 'picture' }` (`src/engine/theme.ts`);
  `renderSpicetifyTheme(theme, { icons })`, where `icons` maps each set icon id to a base64 SVG / PNG / WebP data URI (it throws if one is missing).
- **Packs (U-02):** SVG files in the app (suggested `src/ui/icon-packs/<pack>/<icon>.svg`, imported by Vite), turned into data URIs by the UI. Licences in bundled-assets.md.
- **Add:** a pure `sanitiseSvg(text: string): Result<string, string[]>` in a new engine file (no scripts, event attributes, external links or `<foreignObject>`),
  test-first; adapter methods `saveIconFile(base64: string, kind: 'svg' | 'png' | 'webp'): Promise<Result<string, AppError>>` (path under `assets/icons/`),
  `searchIcons(query)` (network in Rust only), and for U-04 `setShortcutIcon(icoPath)` / `resetShortcutIcon()`, which only ever touch Theme Studio-made shortcuts.

## Units

### U-01: Icons in the theme format and renderer · Phase **A** · status: done
**Delivers:** theme format v1 `icons` section (designed in I-002 U-04); `render.ts` replaces an icon by hiding Spotify's SVG and drawing ours
(CSS `mask-image` with a data URI, so it takes the theme colour; full-colour pictures as `background-image`). Icon catalogue `src/engine/icons.ts` (≥ 12 icons incl. the logo; the 16 ids and names already exist since I-002 U-04: add selectors, never rename or remove an id, ADR-0015).
**Acceptance criteria:**
- [x] Snapshot tests for a mask icon and a full-colour icon. Unknown icon ids are rejected by the validator with a readable message. Evidence: `icons > matches the reviewed snapshot of a mask icon and a full-colour icon` (`__snapshots__/icons.user.css`, reviewed by eye), `a mask icon takes the colour…`, `a full-colour icon is drawn as a picture…`; validator: theme.test `icons.rocket is not an icon Theme Studio knows.`
- [x] Every icon selector exists in the recorded Spotify class list (same integration test as I-006 U-01). Evidence: `icon selectors > <icon> uses only class names, test ids and icon shapes recorded from Spotify 1.3.13.2972` (16 tests), `maps at least 12 icons, the logo among them` (15 mapped), `uses no hashed class names`

### U-02: Icon packs · Phase B · status: done
**Acceptance criteria:**
- [x] ≥ 3 built-in packs covering every catalogue icon; licences in `docs/reference/bundled-assets.md`. Evidence: `iconPacks.test.ts` (3 packs × 16 icons, all pass `sanitiseSvg`, all differ); the Icons screen (`App.icons.test.tsx`, 7 tests; e2e `icons.spec.ts`, 2 tests: pick pack, per-icon switch-back, Apply, no spill 320–1440 px).

### U-03: Upload + online icon search · Phase B · status: done
**Acceptance criteria:**
- [x] Upload SVG/PNG/WebP (SVG sanitised: no scripts, no external links). Size limits with friendly messages. Evidence: `svg.test.ts` (22 tests, 5 mutation checks caught), `App.icons.test.tsx` › own pictures (8 tests: cleaned SVG saved and drawn, script refused, wrong kind and over 1 MB refused before saving, PNG as picture, failures only through plain messages); Rust `assets::tests` (icons that lie about their kind or hold a script are refused); system test `saves an icon picture, reads it back, and refuses…`; e2e upload and refused-script journeys.
- [x] Online search of a free icon library from the app; chosen icons cached in `%APPDATA%\ThemeStudio\assets\icons\`. Evidence: Rust `icons::tests` (8: licence filter, web-address safety, offline stays offline, not-an-SVG refused), `App.icons.test.tsx` search tests (hit → one click → saved → in the CSS; offline message), system test for refused names; the real service was looked at once by hand (`api.iconify.design/search`, `[observed 2026-12-11]`). Tests never use the network.

### U-04: Desktop shortcut icon · Phase B · status: done
**Acceptance criteria:**
- [x] The app can set a custom icon on a Theme Studio-made Spotify shortcut (desktop / Start menu) and put the original back. Spotify.exe is untouched (a test checks its hash before/after in the system test). Evidence: Rust `shortcut::tests` (6: ICO wrapping, refusals, only our files are removed, the owner's own shortcut and `Spotify.exe` untouched); system test `makes Theme Studio's own Spotify shortcuts…` (real PowerShell makes both shortcuts, Windows reports target and icon, hash of `Spotify.exe` equal before and after, the owner's own shortcut file unchanged); `App.icons.test.tsx` › Spotify shortcut icon (4); e2e with a real canvas.
- [x] The UI explains plainly that the running window's own icon may still show Spotify's. Evidence: `shortcutWindowNote` shown on the screen (test `makes the shortcut from the logo icon, says what it did, and warns…`).

### U-05: Tutorial + M5 · Phase B · status: done (the owner signed off version 1.0 on 2026-12-12; they did not say whether they tried icons on real Spotify)
**Acceptance criteria:**
- [x] `docs/tutorials/change-icons.md` written (every step matches the screens as tested).
- [x] Real-Spotify check with the owner (restarts Spotify; the icon selectors are `[inferred]` until then). Tag `v0.5.0`. Confirmed by the owner 2026-12-13 ("the icons works"). No tag: versions are automatic (ADR-0020).

### U-06: Photos as icons, and a shortcut that follows them · Phase B · status: done (2026-12-13, owner report)
**Acceptance criteria:**
- [x] A JPG or large photo is accepted, cut to a square and keeps its own colours. Evidence: `App.icons.test.tsx` › photos as icons (5 tests); system `icons.spec.ts`.
- [x] The shortcut wears the whole photo, and the new one after switching. Evidence: system `regression: the shortcut wears the whole uploaded JPG photo…` (Windows is asked what it shows); Rust `regression_switching_the_picture_gives_the_shortcut_a_new_icon_file`.
- [x] "Your picture" brings the upload box into sight. Evidence: e2e `regression: pressing Your picture…`.

### U-07: Offer only icons Spotify can show · engine catalogue · status: done (2026-12-13)
**Acceptance criteria:**
- [x] Heart and saved use hooks Spotify really puts on the button. Evidence: `render-selectors.test.ts` regressions, against `live-classes.txt`.
- [x] Your Library is shown as not available; the logo says it is for the shortcut only and the look-alike draws none. Evidence: same file and `App.icons.test.tsx`.
- [x] The owner sees the heart and tick change in their Spotify (only they can look). Confirmed by the owner 2026-12-13 ("the icons works").

### U-08: A picture keeps its own colours · Phase B · status: done (2026-12-13, owner report)
The owner: "why is it only making it a outline of the photo i choose". Their pictures had see-through parts (11 % and 19 %), so they
were painted in one colour.
**Acceptance criteria:**
- [x] A JPG/PNG/WebP with colours of its own keeps them, see-through parts or not; a plain black, white or grey drawing takes the button's colour. Evidence: `iconPainter.test.ts`; e2e `regression: a picture with see-through parts keeps its colours…`.
- [x] The shortcut wears such a picture in its colours. Evidence: system `regression: a picture with see-through parts is worn in its own colours…`.
- [x] The box shows how the current picture is drawn and changes it at once; the tile shows it as it is. Evidence: `App.icons.test.tsx` › photos as icons.

### U-09: A short, grouped Icons menu · Phase B · status: done (2026-12-13)
The owner: "optimize the icons menu because its hard to navigate". It was 3,700 px of big cards in a narrow column. **Design
(brainstorming; the owner picked it from three):** groups that open and close (Player buttons open at first; Save, queue and sound;
Top and side; Desktop shortcut), one small row per icon, its choices opening right under it. Not picked: a picture grid; picking icons
by clicking the preview.
**Acceptance criteria:**
- [x] Under 700 px tall when it opens; every icon in exactly one group. Evidence: e2e `regression: the Icons menu is short…`; `App.icons.test.tsx`.
- [x] A row opens its choices under it; a group says how many icons are changed. Evidence: `App.icons.test.tsx`.

### U-10: A see-through picture stays see-through · Phase B · status: done (2026-12-13)
- [x] The shortcut draws nothing behind the owner's own picture. Evidence: `App.icons.test.tsx` regression; system `icons.spec.ts` (the corner of the icon file is fully see-through).

### U-11: One shortcut box, the chosen file's name, readable rows · status: done (2026-12-13)
The owner: "combine these two, bc they are for the same thing"; "it says \"no file chosen\""; "why is it vertical text".
- [x] The logo's picture and the shortcut are one box. Evidence: `App.icons.test.tsx` regression.
- [x] The box names the picked file; the browser's "No file chosen" is not drawn. Evidence: `App.icons.test.tsx`, `icons.spec.ts` regressions.
- [x] The two rows that cannot be changed read across. Evidence: `icons.spec.ts` regression (they were one letter per line).

## Bolt log
| Date | Model | Units | Result | Commits |
|---|---|---|---|---|
| 2026-12-11 | Opus 5.5 (Phase A) | U-01 | `ICON_CATALOGUE` (15 of 16 icons mapped; Now Playing view has no stable marker in 1.3.13 and draws nothing) and `renderIcons` (section 10: hide Spotify's shapes with `visibility`, draw the owner's picture as a `currentColor` stencil or a full-colour background; strict base64 SVG/PNG/WebP check). Class names alone could not tell play from pause or most player buttons apart, so Spotify's `data-testid` values and the play/pause shapes were **read** from Spicetify's untouched extracted copy and recorded as fixtures (`testids.txt`, `icon-paths.txt`); play and pause are told apart by `svg:has(path[d^=…])`, which works in any language. `docs/reference/icons.md` + `docs-icons.test.ts`. **Bug found:** the theme speed test set a play icon without its picture and now (rightly) threw; fixed in the test data, red before and green after. **Mutation checks:** 7 planted bugs, all caught. Coverage 96.8 % engine branches. Review: inline, no blockers. **Open for M1:** logo, home and search selectors `[inferred]`; `:has()` support in Spotify's Chromium `[prior]` | this commit |
| 2026-12-11 | Sonnet 5.5 | U-02 (+ `sanitiseSvg` for U-03) | New **Icons** screen (nav button, `view === 'icons'`): Original / Rounded / Bold / Solid, 16 tiles with a Use checkbox each; icons are part of the design (saved, edited, re-applied) and resolved at Apply time (`pack:` → data URI, a file under `assets/` → `readAsset`). **Decisions:** packs are generated from one set of paths in TS (no downloads, no licence trouble); "Now Playing view" is shown as not available. **Not done yet:** the Spotify look-alike preview does not show icon changes (the owner may want it: asked in HANDOFF). **Bug found:** `[style]` selector matched an emptied style attribute (React leaves `style=""`); replaced by an explicit class. New engine export `sanitiseSvg` (4 mutation checks all caught). Review: no blockers | this commit |
| 2026-12-11 | Sonnet 5.5 | U-03 | Adapters `saveIconFile`, `searchIcons`, `fetchIconSvg` (Rust `icons.rs`, `assets::save_icon_file`; fake + docs). Per-icon **Picture** panel on the Icons screen: upload, or search and pick; "Colour it like my theme" switches stencil vs. own colours. **Decisions:** the online library is **Iconify** (`api.iconify.design`, free, no key, already reachable with the `ureq` the app uses, so no new dependency); only sets whose licence needs no credit are listed (MIT, Apache-2.0, ISC, CC0, 0BSD, Unlicense, BSD-3), so the owner never has to credit anyone; the page cleans every SVG with `sanitiseSvg`, Rust re-checks (second lock). **Bug found by the system test:** the environment guide (I-005 U-04) covered the window of every system spec whose data folder had no Spotify; fixed by giving the whole system run a pretend desktop Spotify (harness) and updating the two expectations. Review (inline): no blockers | this commit |
| 2026-12-11 | Sonnet 5.5 | U-04 | New module `shortcut.rs` + commands `set_shortcut_icon`, `reset_shortcut_icon`, `shortcut_icon_active`; adapters + fake; `IconPainter` (canvas, injected like the photo reader) draws the design's logo icon on a rounded square in the design colours as a 256 px PNG; Rust wraps it into an `.ico` (PNG inside ICO needs no image library). **Decision:** Theme Studio makes **its own** shortcut named "Spotify (Theme Studio).lnk" (Desktop and Start menu) rather than editing the owner's Spotify shortcuts: nothing of theirs is ever changed, "original back" means removing ours. The `.lnk` is made by PowerShell's `WScript.Shell` with values passed in the environment. Review: no blockers | this commit |
| 2026-12-13 | Sonnet 5.5 | U-06, U-07 | Found by driving the built app: photos refused (JPG, over 1 MB); drawn small on a square; a stencil photo is a blank block; one icon file name, so a running program kept the old picture (reproduced: red stayed after switching to blue, a new name showed green); upload box out of sight. Read in Spotify's code: no logo on desktop (web player only), no picture in the Your Library header, no `main-addButton-button` on any element (css-map lists it, the same trap as the M2 parts). Fixes undone once and the tests failed again (Rust 1, screen 2). Selector values only: no engine API or format change. Inline review: no blockers; nits: designs saved before with a photo stencil still draw a block in Spotify (upload again); the icon hooks stay `[inferred]` until the owner looks. | this commit |
| 2026-12-13 | Sonnet 5.5 | U-08 | Cause found from the owner's saved files (see-through parts, so a stencil was chosen) and the code. Also: the box did nothing to an uploaded picture, and every tile was drawn as a mask. Fix removed once: 4 screen tests and the e2e test failed; restored, green. No engine or theme-format change. Inline review: no blockers; nit: a picture uploaded before this stays a stencil until the box is unticked or it is uploaded again. | this commit |
| 2026-12-13 | Sonnet 5.5 | U-09, U-10 | Layout chosen by the owner from three. Red first (screen tests, system corner check), then green. A pack's line drawing keeps its square (it would be hard to see without). Inline review: no blockers; nit: the search results inside a row still use the old small cards. | this commit |
| 2026-12-13 | Sonnet 5.5 | U-11 | Red first, green. Inline review: no blockers. | this commit |
