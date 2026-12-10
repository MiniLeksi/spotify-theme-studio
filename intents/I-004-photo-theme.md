# I-004: Turn my photo into a matching Spotify

- Status: todo
- Milestone: M4 (`v0.4.0`) · Phase: engine A (Opus), UI B (Sonnet)
- Related ADRs: 0003, 0005, 0014

## Intent
The owner drops in a photo they love. Spotify takes on its colours, stays readable, and can show the photo itself
behind everything.

## Units

### U-01: Palette extraction (TDD) · Phase **A** · status: todo
**Delivers:** `src/engine/extract.ts`: `extractPalette(pixels: Uint8ClampedArray, w, h) → Swatch[]` (k=6, OKLab,
deterministic k-means++ with a fixed seed), and `schemeFromPhoto(swatches, { accentIndex?, mode })`.
**Acceptance criteria:**
- [ ] Synthetic images (two-colour halves, gradients, a near-greyscale photo) give the expected dominant/accent picks.
- [ ] The same input always gives the same output.
- [ ] 128×128 input extracts in under 50 ms (a perf test with a generous CI margin).
- [ ] All outputs pass C1–C5.

### U-02: Wallpaper CSS renderer · Phase **A** · status: todo
**Delivers:** `render.ts` extended. When `wallpaper.enabled`, `user.css` includes the spike-verified selectors with the data
URI, blur, dim and the six photo filters the owner chose (visual-design.md §3: original, black & white, duotone, film grain, vivid, faded + vignette); defaults blur 16 px, darken 55 %.
The C6 check is in `contrast.ts` and uses the *filtered* photo colours.
**Acceptance criteria:**
- [ ] Snapshot test of `user.css`. A test proves C6 forces readability on a white photo.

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
