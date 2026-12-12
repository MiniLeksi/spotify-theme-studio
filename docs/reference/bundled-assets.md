# Reference: bundled assets and their licences

*Reference · source of truth: `BUNDLED_FONTS` in `src/engine/fonts.ts` (I-006 U-02) and, later, the icon packs (I-007 U-01).
`tests/integration/docs-assets.test.ts` checks that this page lists every bundled font with the licence the code records.*

Morphfy JS Atelier is a personal tool (ADR-0002) and these files are never redistributed beyond the owner's PC, but only assets whose
licence allows copying and bundling are accepted anyway, so the public repository stays clean.

## Fonts

All twenty come from Google Fonts and are published under the **SIL Open Font License 1.1** (OFL-1.1): free to use, bundle and embed;
the font may not be sold on its own, and a modified version must not keep the original name. `[prior]`: recorded from knowledge of
the Google Fonts catalogue, and now `[observed]`: the files came from the Fontsource npm packages on 2026-12-11 (the owner approved the
download), each package's licence file says SIL Open Font License 1.1, and `tests/integration/bundled-font-files.test.ts` checks that every
file exists, is WOFF2 and carries that licence text. The files live in `src-tauri/assets/fonts/` (all 20 together are about 650 KB),
are embedded in the program, and are copied to `assets/fonts/` in the data folder at every start. `npm run fonts:collect` refreshes them
from the packages (pinned in `package.json`: `@fontsource-variable/*` 5.3.x, and static `@fontsource/*` for DM Serif Display, Space Mono,
IBM Plex Mono and Bebas Neue).

**Known limit:** the four static fonts ship their regular weight only (400), so a bold choice on Space Mono or IBM Plex Mono is the browser's
synthesised bold. The variable fonts carry their whole weight range.

**Fonts downloaded from Google Fonts** are saved as `assets/fonts/google-<name>.woff2` with a `google-<name>.licence.txt` note. Only families
that Google's own catalogue marks `isOpenSource` are accepted; anything else is refused with a plain message.

Files: `assets/fonts/<id>.woff2` in Morphfy JS Atelier's data folder; the latin subset of the variable font where one exists.

| Id | Family | Style group | Weights | Licence | Source |
|---|---|---|---|---|---|
| `inter` | Inter | sans | 100–900 | OFL-1.1 | Google Fonts |
| `manrope` | Manrope | sans | 200–800 | OFL-1.1 | Google Fonts |
| `dm-sans` | DM Sans | sans | 100–900 | OFL-1.1 | Google Fonts |
| `plus-jakarta-sans` | Plus Jakarta Sans | sans | 200–800 | OFL-1.1 | Google Fonts |
| `space-grotesk` | Space Grotesk | sans | 300–700 | OFL-1.1 | Google Fonts |
| `outfit` | Outfit | sans | 100–900 | OFL-1.1 | Google Fonts |
| `sora` | Sora | sans | 100–800 | OFL-1.1 | Google Fonts |
| `work-sans` | Work Sans | sans | 100–900 | OFL-1.1 | Google Fonts |
| `nunito` | Nunito | sans | 200–900 | OFL-1.1 | Google Fonts |
| `rubik` | Rubik | sans | 300–900 | OFL-1.1 | Google Fonts |
| `archivo` | Archivo | sans | 100–900 | OFL-1.1 | Google Fonts |
| `ibm-plex-sans` | IBM Plex Sans | sans | 100–700 | OFL-1.1 | Google Fonts |
| `fraunces` | Fraunces | serif | 100–900 | OFL-1.1 | Google Fonts |
| `playfair-display` | Playfair Display | serif | 400–900 | OFL-1.1 | Google Fonts |
| `lora` | Lora | serif | 400–700 | OFL-1.1 | Google Fonts |
| `dm-serif-display` | DM Serif Display | serif | 400 | OFL-1.1 | Google Fonts |
| `jetbrains-mono` | JetBrains Mono | mono | 100–800 | OFL-1.1 | Google Fonts |
| `space-mono` | Space Mono | mono | 400, 700 | OFL-1.1 | Google Fonts |
| `ibm-plex-mono` | IBM Plex Mono | mono | 100–700 | OFL-1.1 | Google Fonts |
| `bebas-neue` | Bebas Neue | display | 400 | OFL-1.1 | Google Fonts |

Windows fonts (Segoe UI, Bahnschrift, …) are never copied: a design names them and Spotify draws them from Windows.

## Morphfy JS Atelier's own window fonts

Not for designs: these draw Morphfy JS Atelier's own "Mixing desk" window (docs/explanation/visual-design.md §1). They come from npm as
pinned dependencies and are bundled into the app by Vite, so the window needs no internet. The owner approved the download on 2026-12-11.

| Font | Package | Version | Licence | Used for |
|---|---|---|---|---|
| Big Shoulders Display (variable) | `@fontsource-variable/big-shoulders-display` | 5.3.1 | OFL-1.1 | Logo, panel titles, the Apply button |
| Figtree (variable) | `@fontsource-variable/figtree` | 5.3.1 | OFL-1.1 | All other text |

Fallbacks if a file fails to load: Bahnschrift and Segoe UI (both ship with Windows).

## Icon packs

Three packs, **Rounded** (thin outlines), **Bold** (thick lines) and **Solid** (filled shapes), each with a drawing for all 16 catalogue
icons. The drawings are **original work made for this project** (simple geometric paths, 24 × 24, written by hand in `src/ui/iconPacks.ts`,
painted three ways), so there is no third-party licence to carry; they share the repository's licence. Nothing was downloaded.
A pack icon is referred to as `pack:<pack>/<icon>` in a design (for example `pack:bold/play`). `src/ui/iconPacks.test.ts` checks that every pack
covers every icon, that each drawing passes `sanitiseSvg`, and that the packs differ from each other.

## The app's own lettering
These are only for Morphfy JS Atelier's own window, never written into a design. They come from the Fontsource npm packages (pinned at 5.3.1 in `package.json`), are built into the app, and are under the SIL Open Font License 1.1 (each package's licence file, `[observed]` in the npm listing, 2026-12-12).

| Font | Used for | Licence |
|---|---|---|
| Ballet | the greeting on the welcome screen | OFL-1.1 |
| Pinyon Script | the app's name under the greeting | OFL-1.1 |
| Figtree, Big Shoulders Display, Playfair Display | the rest of the window | OFL-1.1 |
