# I-004: Turn my photo into a matching Spotify

- Status: in-progress (U-01, U-02 done)
- Milestone: M4 (`v0.4.0`) · Phase: engine A (Opus), UI B (Sonnet)
- Related ADRs: 0003, 0005, 0014

## Intent
The owner drops in a photo they love. Spotify takes on its colours, stays readable, and can show the photo itself
behind everything.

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

### U-03: Photo tab UI · Phase B · status: todo
**Acceptance criteria:**
- [ ] Drag-and-drop plus a file picker (jpg, png, webp; up to 30 MB). Larger or unsupported files get a friendly message.
- [ ] The image is downscaled in a canvas and the swatches are shown. Clicking a swatch sets it as the accent, and the preview updates.
- [ ] The photo is copied into `%APPDATA%\ThemeStudio\images\<sha256>.jpg` when the theme is saved.

### U-04: Wallpaper controls · Phase B · status: todo
**Acceptance criteria:**
- [ ] A toggle plus blur and dim sliders and the chosen filter presets. The preview shows the wallpaper effect live.
- [ ] The photo is re-encoded to JPEG ≤1920 px before embedding. The `user.css` size is logged and kept under 1.5 MB.

### U-05: Tutorial "photo-theme" + owner check · Phase B · status: todo
**Acceptance criteria:**
- [ ] `docs/tutorials/photo-theme.md`. The owner confirms M4. Tag `v0.4.0`.

## Bolt log
| Date | Model | Units | Result | Commits |
|---|---|---|---|---|
| 2026-12-10 | Opus 5.5 (Phase A) | U-01 | `extract.ts`: `extractPalette` (alpha-aware 5-bit histogram → weighted k-means++ in OKLab, fixed seed), `pickAccent` (chroma × share^0.3, half score for very dark/light, grey photo → dominant), `schemeFromPhoto` (dominant → surfaces, accent → buttons). `scheme.ts` refactor: new `schemeFromColours({accent, surface})`; `schemeFromSeed` is the one-colour case (all scheme tests unchanged and green). Test-first, oracles independent of the code (the input colours; `schemeFromSeed` itself). **Mutation checks:** 12 planted bugs over two rounds. 3 survived the first tests → tests strengthened: dark-vivid tone penalty (a more convincing violet), k-means stopping after one pass (new test: swatches settle on each area's average). **Kept survivor:** plain weighted starts instead of k-means++ pass every test, even a 1 % red patch, after two different attempts; k-means++ stays as cheap insurance (documented). Coverage gate caught untested defensive branches (engine branches 90.8 % < 95 %) → k-means rewritten with per-point records and plain loops → 95.6 %. Perf: 128×128 worst-case noise under 50 ms; `schemeFromPhoto` under 2 ms. Accent score differs from the plan (doc updated, reason given). Review: inline, no blockers | this commit |
| 2026-12-10 | Opus 5.5 (Phase A) | U-02 | `wallpaper.ts`: the six looks as one `backdrop-filter` list (`photoFilterCss`), an engine model of the same CSS filters and the "color" blend (`filteredPhotoColour`, expected values worked by hand from the Filter Effects formulas), rule C6 (`checkWallpaperReadability`: text 7:1 **and secondary text 4.5:1**, every photo colour, every layer, grain and vignette extremes) and its fix (`enforceWallpaperReadability`: darken first up to 90 %, then text lightness; binary searches). `render.ts` section 7 from the spike's proven mechanism; `renderSpicetifyTheme(theme, assets)` takes the photo as a validated image data URI (a crafted URI cannot inject CSS: test). **Bug found by the 300-case property test:** strong film grain sits above the darken layer, so text could become unfixable → grain is now opaque grey noise at grain × 0.2 opacity; `regression: full-strength grain over a white photo can still be made readable`: red → green → red (cap removed) → green. Also found and fixed: the formatter rewrote a snapshot file (snapshots now in `.prettierignore`); a false "made lighter" note when text was already white (test proves it). **Mutation checks:** 11 planted bugs, all caught (after adding the Faded-vignette test). Perf: render with a 1.4 MB photo < 30 ms and < 1.5 MB; C6 worst case 14 ms → under 5 ms after the binary search. Decisions recorded in colour-engine.md and readability-rules.md (C6 stricter: adds secondary text, all photo colours). Review: inline, no blockers | this commit |
