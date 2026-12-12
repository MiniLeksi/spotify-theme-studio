---
done: true
---
# I-004: Turn my photo into a matching Spotify

- Status: **done** 2026-12-12 (the owner signed off version 1.0 on 2026-12-12). Before that: built (U-01 to U-05); waiting for the owner's real-Spotify check and M4 sign-off, then tag `v0.4.0`
- Milestone: M4 (`v0.4.0`) · Phase: engine A (Opus), UI B (Sonnet)
- Related ADRs: 0003, 0005, 0014

## Intent
The owner drops in a photo they love. Spotify takes on its colours, stays readable, and can show the photo itself
behind everything.

## Phase B contract (written by Phase A, I-002 U-07, 2026-12-11)
Exact signatures: [engine-api.md](../docs/reference/engine-api.md). Rules: [ADR-0003](../docs/adr/0003-photo-mode.md), [ADR-0011](../docs/adr/0011-two-phase-model-split.md), [ADR-0016](../docs/adr/0016-adapters-seam-and-fake-pcs.md).
- **Use as is (frozen):** `extractPalette(imageData.data, width, height)` → `Swatch[]` (dominant first) and
  `schemeFromPhoto(swatches, { mode, fill?, accentIndex? })` → `{ colours, adjustments, unresolved, accentIndex }` (`src/engine/extract.ts`);
  `WallpaperLook`, `WALLPAPER_DEFAULTS`, `photoFilterCss(filter, blur)` (use it for the preview too), `enforceWallpaperReadability(colours, mode, look, swatchHexes)`
  → `{ dim, colours, notes, unresolved }` (`src/engine/wallpaper.ts`); `Wallpaper`, `WALLPAPER_FILTERS`, `ThemeSource` `{ kind: 'photo'; image; accentIndex }` (`src/engine/theme.ts`);
  `renderSpicetifyTheme(theme, { wallpaper: dataUri })`, `USER_CSS_LIMIT` (`src/engine/render.ts`).
- **Order on every change:** swatches → `schemeFromPhoto` → if the wallpaper is on, `enforceWallpaperReadability` → show `fix.dim` on the slider
  (C6 may raise it, never lower the owner's value) and put all notes into `theme.adjustments`.
- **Add (new adapter methods, each with a Rust command, the fake, and tests at every level):** `saveImage(jpegBase64: string): Promise<Result<string, AppError>>`
  returning the relative path `images/<sha256>.jpg` (the validator only accepts safe relative paths); `readAsset(path)` (shared with I-006) to get the data URI back at Apply time.
  Downscaling (≈128 px for the palette, ≤ 1920 px JPEG for the wallpaper) happens in a canvas in `src/ui`, never in the engine.

## Units

### U-01: Palette extraction (TDD) · Phase **A** · status: done
**Delivers:** `src/engine/extract.ts`: `extractPalette(pixels: Uint8ClampedArray, w, h) → Swatch[]` (k=6, OKLab,
deterministic k-means++ with a fixed seed), and `schemeFromPhoto(swatches, { accentIndex?, mode })`.
**Acceptance criteria:**
- [x] Synthetic images (two-colour halves, gradients, a near-greyscale photo) give the expected dominant/accent picks. Evidence: `extractPalette > finds both colours of a two-colour picture…`, `…black-to-white gradient…`, `…red-to-blue gradient…`, `pickAccent > uses the dominant colour when the picture is (nearly) grey`, `…small vivid colour over a big dull one`
- [x] The same input always gives the same output. Evidence: `is deterministic: the same pixels always give the same palette` (fails when the k-means seed is replaced by Math.random: checked)
- [x] 128×128 input extracts in under 50 ms (a perf test with a generous CI margin). Evidence: `photo palette budget > extracts the palette of a 128×128 photo in under 50 ms` (worst-case noise)
- [x] All outputs pass C1–C5. Evidence: `schemeFromPhoto > every photo scheme passes the readability rules (400 seeded random photos)` (0 needed adjustments)

### U-02: Wallpaper CSS renderer · Phase **A** · status: done
**Delivers:** `render.ts` extended. When `wallpaper.enabled`, `user.css` includes the spike-verified selectors with the data
URI, blur, dim and the six photo filters the owner chose (visual-design.md §3: original, black & white, duotone, film grain, vivid, faded + vignette); defaults blur 16 px, darken 55 %.
The C6 check is in `contrast.ts` and uses the *filtered* photo colours.
**Acceptance criteria:**
- [x] Snapshot test of `user.css`. A test proves C6 forces readability on a white photo. Evidence: `photo wallpaper > matches the reviewed snapshot` (`__snapshots__/spotify-green-wallpaper.user.css`, reviewed by eye), `enforceWallpaperReadability > a white photo with no darkening: darkens the wallpaper just enough, and says so (vector 4)`, plus the property test `300 seeded random themes, photos, looks and grain: every result is readable`. **Open:** the real look on Spotify (filters in sRGB, grain strength) is `[inferred]` until the M1 acceptance check

### U-03: Photo tab UI · Phase B · status: done
**Acceptance criteria:**
- [x] Drag-and-drop plus a file picker (jpg, png, webp; up to 30 MB). Larger or unsupported files get a friendly message. Evidence: `photo.test.ts` › `checkPhotoFile` (3); `App.photo.test.tsx` › `says in plain words when the file is not a usable picture…`, `a dropped file works like a chosen one`; e2e `a file that is not a picture is explained…`.
- [x] The image is downscaled in a canvas and the swatches are shown. Clicking a swatch sets it as the accent, and the preview updates. Evidence: e2e `a picture gives its colours; another swatch changes the accent…` (real canvas, real PNG); `App.photo.test.tsx` › `clicking another swatch…`.
- [x] The photo is copied into the data folder as `images/<sha256>.jpg` when the design is applied or saved. Evidence: Rust `assets::tests` (SHA-256 vectors, save once, refuse non-JPEG/too big); system `photo.spec.ts` (real app: file exists, JPEG header, design file points at it); `App.photo.test.tsx` › `saves the picture, then writes a design…`; mutation (saveImage bypassed) turned 3 tests red.

### U-04: Wallpaper controls · Phase B · status: done
**Acceptance criteria:**
- [x] A toggle plus blur and dim sliders, the five looks and film grain. The preview shows the wallpaper live. Evidence: `the wallpaper is off until switched on…`; e2e `wallpaper on: the picture shows behind the preview…`.
- [x] The photo is re-encoded to JPEG ≤1920 px before embedding, quality and size stepping down until the text is under ~900 KB. (Not logged: the renderer's hard limit and the next criterion are the guard.) Evidence: `photoCanvas.ts`; e2e and system tests run the real canvas.
- [x] When the renderer refuses a design as too big (`RangeError`), its plain message is shown and Apply does nothing else. Evidence: `App.photo.test.tsx` › `a design too big for Spotify is refused…` (unit; the real canvas never produces a picture that large, so there is no e2e for it).
- [x] The slider shows the darkening the engine actually used (`fix.dim`), and the readability note appears. Evidence: `a white photo: the engine raises the darkening…` (mutation: slider bound to the owner's value → red); e2e `wallpaper on… a white picture is darkened`.

### U-05: Tutorial "photo-theme" + owner check · Phase B · status: done (the owner signed off version 1.0 on 2026-12-12; they applied a photo design on real Spotify)
**Acceptance criteria:**
- [x] `docs/tutorials/photo-theme.md` written.
- [ ] The owner confirms M4 on real Spotify. Tag `v0.4.0`.

### U-06: See-through Now Playing panel · Phase B · status: done
The owner (2026-12-12): the right-hand panel stayed solid while the rest showed the photo.
**Acceptance criteria:**
- [x] On a photo the panel is one see-through layer like the other panels, its cards are see-through, the black ring round it is gone, and its scrolled title bar stays readable. Evidence: `tests/e2e/user-css.spec.ts` › `the Now Playing panel on a photo` (2 regression tests, red → green → red → green).
- [x] The owner sees it on real Spotify. Evidence: the owner's "Looks good" (2026-12-12) on an applied photo design.

## Bolt log
| Date | Model | Units | Result | Commits |
|---|---|---|---|---|
| 2026-12-10 | Opus 5.5 (Phase A) | U-01 | `extract.ts`: `extractPalette` (alpha-aware 5-bit histogram → weighted k-means++ in OKLab, fixed seed), `pickAccent` (chroma × share^0.3, half score for very dark/light, grey photo → dominant), `schemeFromPhoto` (dominant → surfaces, accent → buttons). `scheme.ts` refactor: new `schemeFromColours({accent, surface})`; `schemeFromSeed` is the one-colour case (all scheme tests unchanged and green). Test-first, oracles independent of the code (the input colours; `schemeFromSeed` itself). **Mutation checks:** 12 planted bugs over two rounds. 3 survived the first tests → tests strengthened: dark-vivid tone penalty (a more convincing violet), k-means stopping after one pass (new test: swatches settle on each area's average). **Kept survivor:** plain weighted starts instead of k-means++ pass every test, even a 1 % red patch, after two different attempts; k-means++ stays as cheap insurance (documented). Coverage gate caught untested defensive branches (engine branches 90.8 % < 95 %) → k-means rewritten with per-point records and plain loops → 95.6 %. Perf: 128×128 worst-case noise under 50 ms; `schemeFromPhoto` under 2 ms. Accent score differs from the plan (doc updated, reason given). Review: inline, no blockers | this commit |
| 2026-12-10 | Opus 5.5 (Phase A) | U-02 | `wallpaper.ts`: the six looks as one `backdrop-filter` list (`photoFilterCss`), an engine model of the same CSS filters and the "color" blend (`filteredPhotoColour`, expected values worked by hand from the Filter Effects formulas), rule C6 (`checkWallpaperReadability`: text 7:1 **and secondary text 4.5:1**, every photo colour, every layer, grain and vignette extremes) and its fix (`enforceWallpaperReadability`: darken first up to 90 %, then text lightness; binary searches). `render.ts` section 7 from the spike's proven mechanism; `renderSpicetifyTheme(theme, assets)` takes the photo as a validated image data URI (a crafted URI cannot inject CSS: test). **Bug found by the 300-case property test:** strong film grain sits above the darken layer, so text could become unfixable → grain is now opaque grey noise at grain × 0.2 opacity; `regression: full-strength grain over a white photo can still be made readable`: red → green → red (cap removed) → green. Also found and fixed: the formatter rewrote a snapshot file (snapshots now in `.prettierignore`); a false "made lighter" note when text was already white (test proves it). **Mutation checks:** 11 planted bugs, all caught (after adding the Faded-vignette test). Perf: render with a 1.4 MB photo < 30 ms and < 1.5 MB; C6 worst case 14 ms → under 5 ms after the binary search. Decisions recorded in colour-engine.md and readability-rules.md (C6 stricter: adds secondary text, all photo colours). Review: inline, no blockers | this commit |
| 2026-12-11 | Sonnet 5.5 (Phase B) | U-03, U-04, U-05 (tutorial) | Rust `save_image` (+ base64 decode and SHA-256 written by hand with the published test vectors, so no new library; ask-first rule P19 respected), adapter `saveImage` + fake, `photo.ts` (checks, `photoDesign`, `withImage`), `photoCanvas.ts` (the real reader), `Photo` screen, wallpaper layers in `SpotifyPreview`, App wiring (a photo is the base design while in use; picture saved at Apply/Save; Edit on a saved photo design reads it back), reference `docs/reference/photo.md`. **Decisions:** the saved file name comes from Rust (SHA-256 of the bytes) and is read back from `saveImage`, so a design only points at a real file; the design id uses a short fingerprint of the picture; no new engine exports. **Found while testing:** the look buttons overflowed the left panel at 800 px (fixed: wrapping); system test selectors clashed with the colour panel's swatches (test fixed). Review (inline): no blockers; nits: Compare view has no wallpaper; the tests cannot hear/see real Spotify | this commit |
| 2026-12-12 | Sonnet 5.5 (Phase B) | U-06 | `renderNowPlayingPanel` in the wallpaper part of `user.css`. Cause, read from Spotify's own files: several boxes in the panel each paint the see-through base colour (they add up to nearly solid), the cards are filled with the solid raised colour, and an 8 px black ring is drawn round the panel. No public API or file-format change. **Not verified on real Spotify:** the queue and friends views of the same panel. Gates: check 785 + 209 green, perf 18 green, e2e 112/113: the 50 ms part-editor timing test read 54.5 ms while three other jobs ran; alone it passed 5/5 (it does not use the wallpaper). Review (inline): no blockers | this commit |
| 2026-12-12 | Sonnet 5.5 (Phase B) | bug | The owner saw a block of the artist's colour on artist pages, worse when scrolling. Cause (xpui `1942.js`): an `overscroll-background` layer (whole view, top of the page) and a fade over the header picture (`background-image` + next div's `::after`), both in the cover's colour, meant to sit behind a solid page. Now: design colour without a photo; transparent on a photo, where the header picture fades with Spotify's `--scroll`. Regression tests `user-css.spec.ts` "the colour layers behind an artist page" (red → green → red → green). Review (inline): no blockers; the owner saw it on real Spotify ("Looks good") | this commit |
