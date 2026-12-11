# Reference: photo designs

*Reference · how the Photo screen turns a picture into a design (I-004). Exact engine signatures: [engine-api.md](engine-api.md).*

## What happens, in order
1. **Choose or drop** a JPG, PNG or WebP of at most 30 MB (`checkPhotoFile`, `src/ui/photo.ts`). Anything else gets a plain sentence; an empty or undecodable file says it could not be read.
2. **Two small copies** are made in a canvas (`src/ui/photoCanvas.ts`): about 128 px for the palette, and a JPEG of at most 1920 px for the wallpaper, re-encoded at lower quality or size until its text is under about 900 KB (so `user.css`, which embeds it, stays far below its 1.5 MB limit). Pictures are straightened by their camera orientation; transparency becomes black.
3. **Palette:** `extractPalette` gives up to 6 swatches, dominant first. The engine picks the most vivid usable one as the accent; clicking a swatch picks another (`accentIndex`).
4. **Scheme:** `schemeFromPhoto(swatches, { mode, fill, accentIndex })`. Dark uses the deep fill, light the light fill. Readability is enforced (C1–C5).
5. **Wallpaper (optional):** switch on **Show my picture behind Spotify**, then blur 0–64 px, darken 0–90 %, a look (Original, Black and white, Duotone, Vivid, Faded) and film grain 0–100 %. `enforceWallpaperReadability` (rule C6) may **raise** the darkening or lighten the text; the Darken slider always shows the value really used, and a note explains any change. The preview draws the same layers the renderer writes.
6. **Apply or Save design:** the JPEG is saved first (`saveImage` → `images/<sha256>.jpg` in the data folder; the same picture is stored once), the design then points at that file, and Apply reads it back with `readAsset` to embed it in `user.css`. A design that would be over 1.5 MB is refused with a plain message and nothing is written.

## The design
`source: { kind: 'photo', image, accentIndex }`, `wallpaper: { enabled, image, blur, dim, filter, grain }`. The id is `photo-<8 hex of the picture>-a<accent>-da00` (dark) or `-f100` (light), so applying the same picture, accent and mode reuses the same Spicetify colour scheme. Part styles and fonts work on a photo design like on any other.

## My designs
A photo design is saved like any other and its **Edit** button reopens the Photo screen with the picture (read back from the saved file), the accent, the mode and the wallpaper choices. Editing re-encodes the saved JPEG, so a re-saved design gets a new id.

## Where the code is
`src/ui/photo.ts` (checks, `photoDesign`, `withImage`), `src/ui/photoCanvas.ts` (the real reader), `src/ui/screens/Photo.tsx`, `src/ui/SpotifyPreview.tsx` (wallpaper layers), `src-tauri/src/assets.rs` (`save_image`, base64 and SHA-256, written without extra libraries). Tests: `photo.test.ts`, `App.photo.test.tsx`, `tests/e2e/photo.spec.ts` (real canvas), `assets.rs` unit tests, `src/adapters/images.test.ts`.

## Known limits
- The Compare view in the part editor shows colours only, without the wallpaper.
- Real Spotify's look of the filters and grain is checked by eye at the M4 acceptance check.
