# Reference: engine and adapter API

*Reference · checked against the code at the end of Phase A (2026-12-11, I-002 U-07). `tests/integration/docs-engine-api.test.ts`
fails when an export is added to or removed from `src/engine` or `src/adapters` without this page changing too.*

This is the contract Phase B builds on ([ADR-0011](../adr/0011-two-phase-model-split.md)). The layer rules are in
[architecture.md](../explanation/architecture.md); the file format is in [theme-file-format.md](theme-file-format.md).

## Stability rules

- **Frozen (ADR-0011):** the name, parameters, return shape and meaning of every export listed below. Phase B must not change or
  remove one without the owner's OK (escalate with `ask-the-human`, plain words, recommended option first).
- **Allowed in Phase B:** *adding* new exports or new engine files (for example `src/engine/templates.ts`, I-003 U-01) and *adding*
  methods to `Adapters` (with a Rust command, a fake, and tests at every level). Every addition gets a row on this page in the same commit.
- **Not public:** anything not exported, `*.test.ts`, and `*.testkit.ts` (test-only helpers).
- The engine imports nothing outside `src/engine` (lint rule), never touches the disk or the network, and is deterministic.

## Error conventions

| Where | A problem is reported as | Example |
|---|---|---|
| Reading a theme file | `Result<Theme, string[]>`: every problem, in plain words | `parseTheme(JSON.parse(text))` |
| Engine function given impossible input (a caller bug) | a thrown `RangeError` with a plain message | `parseHex('blue')`, a font used but its file not passed |
| `renderSpicetifyTheme` over 1.5 MB | a thrown `RangeError` the UI can show as is | "This design is too big for Spotify (1.6 MB; …)" |
| Anything on the PC (adapters) | a resolved `Result<T, AppError>`; adapters **never** reject or throw | `{ ok: false, error: { kind: 'apply-failed', detail } }` |

The UI turns an `AppError.kind` into words with `ERROR_MESSAGES` in `src/ui/messages.ts` (one entry per kind; a test fails if one is missing).

## How the pieces fit

```ts
// One colour (src/ui/design.ts does exactly this)
const scheme = schemeFromSeed('#1db954', 'dark');            // readable colours + notes
const theme: Theme = { schemaVersion: 1, id, name, source: { kind: 'colour', seed, fill: 'deep' }, mode: 'dark',
  colours: scheme.colours, parts: {}, fonts: [], icons: {}, adjustments: scheme.adjustments.map((a) => a.note), createdAt, updatedAt };
const files = renderSpicetifyTheme(theme);                    // { colorIni, userCss }
await adapters.applyTheme(theme.id, files);                   // Result<void, AppError>

// Photo (I-004 U-03/U-04): the UI downscales the picture in a canvas first (~128 px)
const swatches = extractPalette(imageData.data, 128, 128);    // dominant first
const photo = schemeFromPhoto(swatches, { mode: 'dark' });    // photo.accentIndex = the chosen accent
const fix = enforceWallpaperReadability(photo.colours, 'dark', look, swatches.map((s) => s.hex)); // rule C6
renderSpicetifyTheme(themeWithWallpaper, { wallpaper: jpegDataUri }); // the adapter reads/encodes the file

// Parts (I-006): enforce before showing, the renderer re-applies it on write
const { parts, notes } = enforcePartReadability(theme.parts, theme.colours, theme.mode);

// Save and load (I-003 U-03)
await adapters.saveDesign(theme.id, serialiseTheme(theme));
const stored = await adapters.listDesigns();                  // [{ id, json }]
const parsed = parseTheme(JSON.parse(json));                  // ok, or the list of problems ("damaged")
```

## `src/engine`

### `src/engine/result.ts`
| Export | Kind | Signature | Notes |
|---|---|---|---|
| `Result` | type | `Result<T, E> = { ok: true; value: T } \| { ok: false; error: E }` | Used by `parseTheme` and every adapter |
| `ok` | function | `ok<T>(value: T)` | |
| `err` | function | `err<E>(error: E)` | |

### `src/engine/random.ts`
| Export | Kind | Signature | Notes |
|---|---|---|---|
| `seededRandom` | function | `seededRandom(seed: number): () => number` | mulberry32; same seed, same sequence. Tests and k-means only |

### `src/engine/colour.ts`
| Export | Kind | Signature | Notes |
|---|---|---|---|
| `Rgb` | interface | `{ r, g, b }`, each 0–1 (screen values) | May stray outside 0–1 before clamping |
| `Oklab` | interface | `{ l, a, b }` | |
| `Oklch` | interface | `{ l, c, h }` (h in degrees) | |
| `parseHex` | function | `parseHex(hex: string): Rgb` | Accepts `#rrggbb`, `rrggbb` or `#rgb`, any case; throws `RangeError` otherwise |
| `toHex` | function | `toHex(rgb: Rgb): string` | Lowercase `#rrggbb`; clips each channel first |
| `srgbToLinear` | function | `srgbToLinear(v: number): number` | 0–1 channel |
| `linearToSrgb` | function | `linearToSrgb(v: number): number` | 0–1 channel |
| `rgbToOklab` | function | `rgbToOklab(rgb: Rgb): Oklab` | |
| `oklabToRgb` | function | `oklabToRgb(lab: Oklab): Rgb` | Unclipped |
| `oklabToOklch` | function | `oklabToOklch(lab: Oklab): Oklch` | |
| `oklchToOklab` | function | `oklchToOklab(lch: Oklch): Oklab` | |
| `oklchToRgb` | function | `oklchToRgb(lch: Oklch): Rgb` | No clamping (may be out of gamut) |
| `inGamut` | function | `inGamut(rgb: Rgb): boolean` | |
| `hexToOklch` | function | `hexToOklch(hex: string): Oklch` | |
| `oklchToHex` | function | `oklchToHex(lch: Oklch): string` | Brings impossible colours on screen by lowering chroma only |

### `src/engine/roles.ts`
| Export | Kind | Signature | Notes |
|---|---|---|---|
| `ROLES` | const | the 18 Spicetify colour roles, in `color.ini` order | [colour-roles.md](colour-roles.md) |
| `Role` | type | one of `ROLES` | |
| `Colours` | type | `Record<Role, string>` | Every role, lowercase `#rrggbb` |
| `ROLE_LABELS` | const | `Record<Role, string>` | Owner-facing names used in adjustment notes |

### `src/engine/contrast.ts`
| Export | Kind | Signature | Notes |
|---|---|---|---|
| `RuleId` | type | `'C1' \| 'C2' \| 'C3' \| 'C5'` | C4 = `labelOn`; C6 = wallpaper.ts |
| `ReadabilityRule` | interface | `{ id, foreground, backgrounds, minimum }` | |
| `READABILITY_RULES` | const | `readonly ReadabilityRule[]` | [readability-rules.md](readability-rules.md) |
| `ReadabilityFailure` | interface | `{ rule, foreground, background, ratio, minimum }` | |
| `Adjustment` | interface | `{ rule, role, against, direction, from, to, note }` | `note` is plain language for the owner |
| `ReadabilityResult` | interface | `{ colours: Colours; adjustments: Adjustment[]; unresolved: ReadabilityFailure[] }` | Never apply a theme with `unresolved` entries |
| `relativeLuminance` | function | `relativeLuminance(hex: string): number` | WCAG 2.x |
| `contrastRatio` | function | `contrastRatio(a: string, b: string): number` | 1–21 |
| `labelOn` | function | `labelOn(background: string): '#000000' \| '#ffffff'` | Rule C4: text on an accent |
| `checkReadability` | function | `checkReadability(colours: Colours): ReadabilityFailure[]` | `[]` = readable |
| `Mode` | type | `'dark' \| 'light'` | |
| `enforceReadability` | function | `enforceReadability(colours: Colours, mode: Mode): ReadabilityResult` | Moves lightness only; input untouched |

### `src/engine/search.ts`
| Export | Kind | Signature | Notes |
|---|---|---|---|
| `smallestPassing` | function | `smallestPassing(low: number, high: number, ok: (n: number) => boolean): number` | Binary search helper |
| `moveLightnessUntil` | function | `moveLightnessUntil(hex: string, lighter: boolean, ok: (hex: string) => boolean): string` | Steps of 0.01 OKLCH lightness |

### `src/engine/scheme.ts`
| Export | Kind | Signature | Notes |
|---|---|---|---|
| `Fill` | type | `'deep' \| 'rich' \| 'light'` | Deep = owner's default for dark; light only with `mode: 'light'` |
| `RoleSpec` | interface | `{ l: number \| 'accent'; lShift?; chroma; chromaOf: 'surface' \| 'seed' \| 'fixed'; hue? }` | One row of the role table |
| `ROLE_TABLE` | const | `Record<Fill, Record<Role, RoleSpec>>` | Copied into [colour-roles.md](colour-roles.md) |
| `accentLightness` | function | `accentLightness(seedL: number, mode: Mode): number` | |
| `schemeFromSeed` | function | `schemeFromSeed(seed: string, mode: Mode, fill?: Fill): ReadabilityResult` | The one-colour scheme |
| `schemeFromColours` | function | `schemeFromColours({ accent, surface }: { accent: string; surface: string }, mode: Mode, fill?: Fill): ReadabilityResult` | Templates (I-003) and photos use this; throws on a fill that doesn't fit the mode |

### `src/engine/extract.ts`
| Export | Kind | Signature | Notes |
|---|---|---|---|
| `Swatch` | interface | `{ hex: string; share: number }` | `share` 0–1 of the visible picture |
| `PhotoScheme` | interface | `ReadabilityResult & { accentIndex: number }` | `accentIndex` goes into `source.accentIndex` |
| `extractPalette` | function | `extractPalette(pixels: Uint8ClampedArray, width: number, height: number, k = 6): Swatch[]` | RGBA pixels (canvas `ImageData.data`); dominant first; deterministic |
| `pickAccent` | function | `pickAccent(swatches: readonly Swatch[]): number` | Index of the most vivid usable swatch |
| `schemeFromPhoto` | function | `schemeFromPhoto(swatches: readonly Swatch[], options: { mode: Mode; fill?: Fill; accentIndex?: number }): PhotoScheme` | Clicking a swatch = pass its index |

### `src/engine/wallpaper.ts`
| Export | Kind | Signature | Notes |
|---|---|---|---|
| `WallpaperLook` | interface | `{ blur: number; dim: number; filter: WallpaperFilter; grain: number }` | The theme's `wallpaper` minus `enabled`/`image` |
| `WALLPAPER_DEFAULTS` | const | `{ blur: 16, dim: 0.55, filter: 'original', grain: 0 }` | Owner's picks |
| `PANEL_ALPHA` | const | `{ main: 0.35, player: 0.5, highlight: 0.6 }` | Same numbers as the renderer |
| `GRAIN_MAX_ALPHA` | const | `0.2` | |
| `VIGNETTE_ALPHA` | const | `0.45` | Faded look |
| `photoFilterCss` | function | `photoFilterCss(filter: WallpaperFilter, blur: number): string` | One `backdrop-filter` list; the UI preview can use it as is |
| `mixColours` | function | `mixColours(bottom: string, top: string, alpha: number): string` | sRGB compositing |
| `filteredPhotoColour` | function | `filteredPhotoColour(hex: string, filter: WallpaperFilter, accent: string): string` | |
| `WallpaperFailure` | interface | `{ rule: 'C6'; foreground: 'text' \| 'subtext'; layer; background; ratio; minimum }` | |
| `checkWallpaperReadability` | function | `checkWallpaperReadability(colours: Colours, look: WallpaperLook, photo: readonly string[]): WallpaperFailure[]` | Rule C6 |
| `WallpaperFix` | interface | `{ dim: number; colours: Colours; notes: string[]; unresolved: WallpaperFailure[] }` | |
| `enforceWallpaperReadability` | function | `enforceWallpaperReadability(colours: Colours, mode: Mode, look: WallpaperLook, photo: readonly string[]): WallpaperFix` | Darkens first (≤ 90 %), then text; the sliders must show `fix.dim` |

### `src/engine/parts.ts`
| Export | Kind | Signature | Notes |
|---|---|---|---|
| `PARTS` | const | part id → owner-facing name (22 parts) | Ids never renamed or removed (ADR-0015) |
| `PartId` | type | a key of `PARTS` | |
| `PART_IDS` | const | `PartId[]` in catalogue order | The inspector's part list |
| `isPartId` | function | `isPartId(id: string): id is PartId` | |
| `PartProperty` | type | `'font' \| 'size' \| 'weight' \| 'colour' \| 'radius' \| 'spacing' \| 'border' \| 'shadow' \| 'glow'` | |
| `PartKind` | type | `'text' \| 'icon' \| 'button' \| 'surface'` | |
| `PartSpec` | interface | `{ kind; selectors; allows: readonly PartProperty[]; background: Role; minimum: number }` | The inspector shows only `allows` |
| `PART_CATALOGUE` | const | `Record<PartId, PartSpec>` | [parts.md](parts.md) |

### `src/engine/partStyles.ts`
| Export | Kind | Signature | Notes |
|---|---|---|---|
| `PartFix` | interface | `{ parts: Theme['parts']; notes: string[] }` | |
| `enforcePartReadability` | function | `enforcePartReadability(parts: Theme['parts'], colours: Colours, mode: Mode): PartFix` | Call on every part edit; show `notes` |
| `renderPartStyles` | function | `renderPartStyles(theme: Theme): string` | user.css section 8 (used by the renderer) |

### `src/engine/fonts.ts`
| Export | Kind | Signature | Notes |
|---|---|---|---|
| `BundledFont` | interface | `{ id; family; group: 'sans' \| 'serif' \| 'mono' \| 'display'; weights; licence; file }` | |
| `BUNDLED_FONTS` | const | `readonly BundledFont[]` (20 fonts) | Files at `assets/fonts/<id>.woff2` in the data folder (I-006 U-04 ships them) |
| `cssFontName` | function | `cssFontName(text: string): string` | Safe quoted family name |
| `usedFonts` | function | `usedFonts(theme: Theme): FontRef[]` | Exactly the fonts whose files the adapter must read for `RenderAssets.fonts` |
| `renderFontFaces` | function | `renderFontFaces(theme: Theme, files?: Readonly<Record<string, string>>): string` | Throws if a used font's file is missing |

### `src/engine/icons.ts`
| Export | Kind | Signature | Notes |
|---|---|---|---|
| `ICONS` | const | icon id → owner-facing name (16 icons) | Ids never renamed or removed |
| `IconId` | type | a key of `ICONS` | |
| `ICON_IDS` | const | `IconId[]` | |
| `isIconId` | function | `isIconId(id: string): id is IconId` | |
| `IconSpec` | interface | `{ selectors: readonly string[] }` | Empty = not drawable on this Spotify (Now Playing view) |
| `ICON_CATALOGUE` | const | `Record<IconId, IconSpec>` | [icons.md](icons.md) |
| `renderIcons` | function | `renderIcons(theme: Theme, files?: Readonly<Partial<Record<IconId, string>>>): string` | Throws if a set icon's picture is missing |

### `src/engine/theme.ts`
| Export | Kind | Signature | Notes |
|---|---|---|---|
| `SCHEMA_VERSION` | const | `1` | |
| `ThemeSource` | type | `{ kind: 'colour'; seed; fill } \| { kind: 'template'; templateId; seed? } \| { kind: 'photo'; image; accentIndex }` | |
| `WALLPAPER_FILTERS` | const | `['original', 'black-and-white', 'duotone', 'vivid', 'faded']` | "Film grain" = `grain > 0` |
| `WallpaperFilter` | type | one of `WALLPAPER_FILTERS` | |
| `Wallpaper` | interface | `{ enabled; image; blur; dim; filter; grain }` | `image` relative to the data folder (`images/<sha256>.jpg`) |
| `BorderStyle` | type | `'solid' \| 'dashed' \| 'dotted'` | |
| `PartStyle` | interface | `{ off?; font?; size?; weight?; colour?; radius?; spacing?; border?; shadow?; glow?; from? }` | `off: true` = template switched off for this part (I-003 U-04) |
| `FontRef` | interface | `{ id; family; source: 'bundled' \| 'windows' \| 'google' \| 'upload'; file?; weights }` | |
| `IconRef` | interface | `{ asset: string; mode: 'mask' \| 'picture' }` | `asset` = `pack:<pack>/<icon>` or a file under `assets/` |
| `Theme` | interface | the whole design (format v1) | [theme-file-format.md](theme-file-format.md) |
| `Migration` | type | `(raw: Record<string, unknown>) => Record<string, unknown>` | |
| `migrateTheme` | function | `migrateTheme(raw, version, migrations?, target?): Result<Record<string, unknown>, string[]>` | Empty while format 1 is the only one |
| `parseTheme` | function | `parseTheme(input: unknown): Result<Theme, string[]>` | Every problem in plain words; "damaged" designs in My designs |
| `serialiseTheme` | function | `serialiseTheme(theme: Theme): string` | Drops `builtIn`; pass the result to `saveDesign` |

### `src/engine/buttons.ts`
| Name | Kind | Value / shape | Notes |
|---|---|---|---|
| `BUTTON_GROUPS` | const | `['top-bar', 'library', 'player']` | Glass buttons (I-016, [ADR-0022](../adr/0022-glass-buttons-on-designs.md)) |
| `ButtonGroup` | type | one of the above | |
| `ButtonLook` | interface | `{ glass: ButtonGroup[]; tinted?: ButtonGroup[]; clarity: number; blur: number }` | The theme's optional `buttons`; absent = all solid. `tinted`: [ADR-0027](../adr/0027-tinted-buttons.md) |
| `BUTTON_STYLES` | const | `['solid', 'glass', 'tinted']` | |
| `ButtonStyle` | type | one of the above | |
| `buttonStyleOf` | function | `buttonStyleOf(look, group): ButtonStyle` | How a design draws one group |
| `BUTTON_DEFAULTS` | const | `{ clarity: 0.45, blur: 14 }` | First strengths |
| `GLASS_BUTTONS` | const | selectors per group | Home/search, Create/filters, player buttons |
| `renderButtonCss` | function | `string` | `user.css` section 7c; empty when every group is solid |

### `src/engine/gradient.ts`
| Name | Kind | Value / shape | Notes |
|---|---|---|---|
| `Gradient` | interface | `{ colours: string[]; angle: number; dim: number }` | The theme's optional `gradient` ([ADR-0024](../adr/0024-background-gradient-on-designs.md)); absent = plain |
| `GRADIENT_MIN_COLOURS` | const | `2` | |
| `GRADIENT_MAX_COLOURS` | const | `4` | |
| `GRADIENT_DIM_MAX` | const | `0.9` | |
| `GRADIENT_DEFAULTS` | const | `{ angle: 160, dim: 0.35 }` | For a new gradient |
| `gradientCss` | function | `gradientCss(colours: readonly string[], angle: number): string` | The CSS `linear-gradient(…)` |
| `gradientSamples` | function | `gradientSamples(colours: readonly string[]): string[]` | The colours and 8 blends between neighbours, for the readability check |
| `readableDim` | function | `readableDim(colours: Colours, gradient: Gradient): number` | Rule C6 over the fade: the asked cover, or just enough more for text to stay readable |

### `src/engine/menus.ts`
| Export | Kind | Signature | Notes |
|---|---|---|---|
| `MENU_STYLES` | const | `['normal', 'frosted', 'tinted']` | Glass menus (I-013, [ADR-0021](../adr/0021-menu-style-on-designs.md)) |
| `MenuStyle` | type | one of `MENU_STYLES` | |
| `MenuLook` | interface | `{ style: MenuStyle; clarity: number; blur: number }` | The theme's optional `menus`; absent = Normal |
| `MENU_DEFAULTS` | const | `{ frosted: { clarity: 0.45, blur: 14 }, tinted: { clarity: 0.35, blur: 0 } }` | First strengths when a look is picked |
| `MENU_CLARITY_MAX` | const | `0.85` | The menu colour is always at least 15 % opaque |
| `MENU_BLUR_MAX` | const | `40` | px |
| `readableClarity` | function | `readableClarity(colours: Colours, look: MenuLook): number` | Rule C7: the clearest the look may be while text (7:1) and secondary text (4.5:1) stay readable over every colour the design can show behind the menu; never more than asked; 0 for Normal |
| `GLASS_SURFACES` | const | `readonly string[]` of CSS selectors | Every pop-up Spotify draws: menus, sub-menus and pop-overs (the playlist picker, device picker), drop-down lists, the search box's drop-down. Hover tooltips are deliberately not in it |
| `renderMenuCss` | function | `renderMenuCss(colours: Colours, look: MenuLook): string` | Section 7b of `user.css`: `GLASS_SURFACES` made see-through (+ blur or tint); a menu inside a pop-up is left clear so it is not painted twice; empty for Normal. Used by `renderSpicetifyTheme` |
| `HOVER_LABEL_STYLES` | const | `['solid', 'frosted']` | Hover labels ([ADR-0026](../adr/0026-hover-labels-on-designs.md)) |
| `HoverLabelStyle` | type | one of `HOVER_LABEL_STYLES` | The theme's optional `hoverLabels`; absent = Spotify's own |
| `HOVER_LABEL_SURFACES` | const | `readonly string[]` of CSS selectors | The two kinds of label box Spotify draws |
| `labelTextOn` | function | `labelTextOn(background: string): '#000000' \| '#ffffff'` | The better of black and white; always at least 4.5:1 |
| `renderHoverLabelCss` | function | `renderHoverLabelCss(colours: Colours, style: HoverLabelStyle): string` | Section 7d of `user.css`: solid accent, or frosted like the menus. Used by `renderSpicetifyTheme` |
| `MENU_ITEM_HOVER` | const | `readonly string[]` of CSS selectors | The menu item under the mouse, reached with the keyboard, or with its sub-menu open, for both kinds of item Spotify 1.3.14 draws (older button, newer `menuRow`); never greyed-out items or the playlist search box |
| `renderMenuHoverCss` | function | `renderMenuHoverCss(colours: Colours): string` | Section 7e of `user.css`, in every design: `MENU_ITEM_HOVER` painted in the accent colour, its text black or white (`labelTextOn`, at least 4.5:1). Used by `renderSpicetifyTheme` |

### `src/engine/mix.ts`
| Export | Kind | Signature | Notes |
|---|---|---|---|
| `TemplateLayer` | type | `'all' \| 'colours' \| 'fonts-and-shapes' \| 'icons'` | |
| `applyTemplateLayer` | function | `applyTemplateLayer(design: Theme, template: Theme, layer: TemplateLayer): Theme` | Keeps the design's id and name; part colours re-checked (I-003 U-04) |
| `copyPartStyle` | function | `copyPartStyle(to: Theme, from: Theme, part: PartId): Theme` | Sets `from: <template id>`, brings the font along |
| `switchOffPart` | function | `switchOffPart(design: Theme, part: PartId): Theme` | `off: true` |

### `src/engine/templates.ts`
| Export | Kind | Signature | Notes |
|---|---|---|---|
| `TEMPLATES` | const | `readonly Theme[]` | Eight built-in full designs (`builtIn: true`), each readable with zero adjustments (I-003 U-01) |
| `templateById` | function | `templateById(id: string): Theme \| undefined` | |

### `src/engine/render.ts`
| Export | Kind | Signature | Notes |
|---|---|---|---|
| `RenderAssets` | interface | `{ wallpaper?: string; fonts?: Record<fontId, dataUri>; icons?: Partial<Record<IconId, dataUri>> }` | Files already read and base64-encoded by the adapter |
| `USER_CSS_LIMIT` | const | `1_500_000` | Characters |
| `SpicetifyFiles` | interface | `{ colorIni: string; userCss: string }` | What `applyTheme` writes |
| `renderSpicetifyTheme` | function | `renderSpicetifyTheme(theme: Theme, assets?: RenderAssets): SpicetifyFiles` | Pure; throws `RangeError` over the limit or when an asset is missing |

### `src/engine/svg.ts`
| Export | Kind | Signature | Notes |
|---|---|---|---|
| `MAX_SVG_BYTES` | const | `200_000` | Characters (I-007 U-03) |
| `sanitiseSvg` | function | `sanitiseSvg(text: string): Result<string, string[]>` | Allow-list checker for pictures the owner uploads or finds online: only drawing tags; no scripts, `on…` attributes, links outside the picture, `url()` outside the picture, `<style>`, `<foreignObject>`, DTDs or stylesheet instructions. `ok` carries the text without prolog and comments; the error lists every problem in plain words |

## `src/adapters`

### `src/adapters/types.ts`
| Export | Kind | Signature | Notes |
|---|---|---|---|
| `APP_ERROR_KINDS` | const | `['spicetify-missing', 'spotify-store-version', 'spotify-running-locked', 'apply-failed', 'file-io', 'offline', 'refused', 'update-failed', 'installed-only', 'unknown']` | Same names as `ErrorKind` in Rust (`src-tauri/src/error.rs`) |
| `AppErrorKind` | type | one of `APP_ERROR_KINDS` | |
| `AppError` | interface | `{ kind: AppErrorKind; detail: string }` | `detail` is for logs, never shown raw |
| `Environment` | interface | `{ spotify: 'desktop' \| 'store' \| 'missing'; spotifyVersion: string \| null; spicetifyVersion: string \| null }` | |
| `StoredDesign` | interface | `{ id: string; json: string }` | |
| `GoogleFontHit` | interface | `{ family: string; category: string; weights: number[] }` | One Google Fonts search result (I-006 U-04) |
| `LastApply` | interface | `{ id: string; spotifyVersion: string \| null }` | The last finished apply (I-005 U-01); Rust note `%APPDATA%\ThemeStudio\last-apply.json` |
| `IconHit` | interface | `{ id: string; setName: string; licence: string }` | One online icon search result; only open licences (I-007 U-03) |
| `UpdateInfo` | interface | `{ version: string }` | A newer version of Morphfy JS Atelier itself that is ready to install (I-011, ADR-0020) |
| `IconFileKind` | type | `'svg' \| 'png' \| 'webp'` | |
| `Adapters` | interface | `detectEnvironment()`, `applyTheme(id, files)`, `readLastApply()`, `appVersion()`, `checkForUpdate()`, `installUpdate()`, `restoreSpotify()`, `saveDesign(id, json)`, `listDesigns()`, `deleteDesign(id)`, `listWindowsFonts()`, `searchGoogleFonts(query)`, `downloadGoogleFont(family, weights)`, `readAsset(path)`, `saveIconFile(base64, kind)`, `searchIcons(query)`, `fetchIconSvg(id)`, `setShortcutIcon(pngBase64)`, `resetShortcutIcon()`, `shortcutIconActive()`, `saveImage(jpegBase64)`, `spotifyButtonAdded()`, `addSpotifyButton()`, `removeSpotifyButton()`; each `Promise<Result<…, AppError>>` | Rust commands: `detect_environment`, `write_theme_files` + `spicetify_apply` (also writes the last-apply note), `read_last_apply`, `check_for_update`, `install_update`, `spicetify_restore`, `save_theme`, `list_themes`, `delete_theme`, `list_windows_fonts`, `search_google_fonts`, `download_google_font`, `read_asset`, `save_icon_file`, `search_icons`, `fetch_icon_svg`, `set_shortcut_icon`, `reset_shortcut_icon`, `shortcut_icon_active`, `save_image`, `spotify_button_status`, `add_spotify_button`, `remove_spotify_button` |

### `src/adapters/tauri.ts`
| Export | Kind | Signature | Notes |
|---|---|---|---|
| `toAppError` | function | `toAppError(error: unknown): AppError` | Anything Tauri rejects with → an `AppError` |
| `tauriAdapters` | const | `Adapters` | The only file that imports `@tauri-apps/api` |

### `src/adapters/fake.ts`
| Export | Kind | Signature | Notes |
|---|---|---|---|
| `FakeCall` | type | one record per request, e.g. `{ method: 'applyTheme'; id; files }` | |
| `FakeAdapters` | interface | `Adapters & { calls; fail(method, error); succeed(method); publishUpdate(update) }` | |
| `HEALTHY_ENVIRONMENT` | const | desktop Spotify 1.3.13 + Spicetify 2.46.7 | |
| `FAKE_WINDOWS_FONTS` | const | the Windows fonts the fake PC has | |
| `FAKE_GOOGLE_FONTS` | const | the fake's small Google catalogue (`GoogleFontHit[]`) | |
| `FAKE_FONT_URI` | const | a tiny stand-in font data URI | |
| `FAKE_IMAGE_URI` | const | a tiny stand-in JPEG data URI (what the fake `readAsset` gives for `images/…`) | |
| `FAKE_ICON_HITS` | const | the fake's online icon library (`IconHit[]`) | |
| `FAKE_ICON_SVG` | const | the SVG the fake sends for any of them | |
| `createFakeAdapters` | function | `createFakeAdapters(environment?: Environment, lastApply?: LastApply \| null, update?: UpdateInfo \| null): FakeAdapters` | Unit tests and Playwright |

### `src/adapters/windowControls.ts`
| Export | Kind | Signature | Notes |
|---|---|---|---|
| `WindowControls` | interface | `minimize()`, `toggleMaximize()`, `close()`, `isMaximized()`, `setZoom(factor)`; each `Promise`, never rejects | Not part of `Adapters`: these move the window, they do not read or write the PC |
| `tauriWindow` | const | `WindowControls` | `@tauri-apps/api/window`; permissions in `src-tauri/capabilities/default.json` |
| `FakeWindow` | interface | `WindowControls` + `calls` + `zooms` | |
| `createFakeWindow` | function | `createFakeWindow(): FakeWindow` | Remembers what was asked; flips maximised on each toggle |
| `cssZoomWindow` | function | `cssZoomWindow(base: WindowControls, root?: HTMLElement): WindowControls` | For a plain browser: zoom is CSS `zoom` on the page; the real app zooms its webview |

### `src/adapters/index.ts`
| Export | Kind | Signature | Notes |
|---|---|---|---|
| `insideTauri` | function | `insideTauri(scope?: object): boolean` | |
| `adapters` | function | `adapters(scope?: object): Adapters` | Real inside the app, fake in a browser; `main.tsx` calls it once |
| `windowControls` | function | `windowControls(scope?: object): WindowControls` | The title bar's buttons: real window inside the app, recording fake in a browser (I-008 U-03) |
| `fakeEnvironment` | function | `fakeEnvironment(search: string): Environment` | `?pc=spicetify-missing` \| `store-spotify` \| `no-spotify` ([ADR-0016](../adr/0016-adapters-seam-and-fake-pcs.md)) |
