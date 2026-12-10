# Reference: bundled assets and their licences

*Reference · source of truth: `BUNDLED_FONTS` in `src/engine/fonts.ts` (I-006 U-02) and, later, the icon packs (I-007 U-01).
`tests/integration/docs-assets.test.ts` checks that this page lists every bundled font with the licence the code records.*

Theme Studio is a personal tool (ADR-0002) and these files are never redistributed beyond the owner's PC, but only assets whose
licence allows copying and bundling are accepted anyway, so the public repository stays clean.

## Fonts

All twenty come from Google Fonts and are published under the **SIL Open Font License 1.1** (OFL-1.1): free to use, bundle and embed;
the font may not be sold on its own, and a modified version must not keep the original name. `[prior]`: recorded from knowledge of
the Google Fonts catalogue. The font files are **not in the repository yet**: they are downloaded (with the owner's OK) when the font
picker is built (I-006 U-04), and each licence is then re-checked against the `OFL.txt` that ships with the font, and this table
updated to `[observed]`.

Files: `assets/fonts/<id>.woff2` in Theme Studio's data folder; the latin subset of the variable font where one exists.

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

## Icon packs

Added by I-007 U-01.

## Theme Studio's own window fonts

Not for designs: these draw Theme Studio's own "Mixing desk" window (docs/explanation/visual-design.md §1). They come from npm as
pinned dependencies and are bundled into the app by Vite, so the window needs no internet. The owner approved the download on 2026-12-11.

| Font | Package | Version | Licence | Used for |
|---|---|---|---|---|
| Big Shoulders Display (variable) | `@fontsource-variable/big-shoulders-display` | 5.3.1 | OFL-1.1 | Logo, panel titles, the Apply button |
| Figtree (variable) | `@fontsource-variable/figtree` | 5.3.1 | OFL-1.1 | All other text |

Fallbacks if a file fails to load: Bahnschrift and Segoe UI (both ship with Windows).
