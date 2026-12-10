# 0017. Ship the app window's fonts inside the app, from the Fontsource npm packages

- Status: Accepted
- Date: 2026-12-11
- Decided by: Claude (technical); the owner approved the download in a dialog ("Yes, download both (Recommended)", owner log 2026-12-11)
- Related: ADR-0002, ADR-0004, [visual design](../explanation/visual-design.md) §1, [bundled assets](../reference/bundled-assets.md), I-002 U-06

## Context
The owner picked the "Mixing desk" look, whose type is **Big Shoulders Display** (logo, panel titles, Apply) and **Figtree** (all other text)
(visual-design.md §1) `[observed]`. Neither font is on Windows `[observed]`. The app must work offline and with no accounts (ADR-0002), and its
page runs under a strict Content Security Policy that allows no outside requests (I-002 U-01) `[observed]`.

## Decision
We will install the fonts as npm packages, **`@fontsource-variable/big-shoulders-display`** and **`@fontsource-variable/figtree`**
(exact version 5.3.1, SIL Open Font License 1.1), import them once in `src/main.tsx`, and let Vite bundle the WOFF2 files into the app.
`src/ui/app.css` names them with Windows fallbacks (`Bahnschrift`, `Segoe UI`). This covers **the app's own window only**.
The fonts a *design* puts into Spotify are a separate path: files in the data folder, embedded into `user.css` (fonts.ts, I-006).

## Alternatives considered
| Option | Why not |
|---|---|
| Google Fonts `<link>` at runtime | Needs internet; blocked by the CSP; sends a request to Google on every start |
| Download the font files by hand into `src/ui/fonts/` | Same files, but no version, no licence record and no easy update; Fontsource packages carry both |
| Windows fonts only (Segoe UI, Bahnschrift) | Not the look the owner picked |
| Static (non-variable) Fontsource packages | One file per weight; the variable files cover every weight the design uses in one file each |

## Consequences
+ The window looks the same on any PC, offline, with no outside request. Licences are recorded in bundled-assets.md.
+ Updating a font is a normal dependency update (exact versions, P7: check the newest first).
− About 105 KB more in the app: five variable WOFF2 subsets (latin, latin-ext, and Vietnamese for Big Shoulders); the page only loads
  the subsets its text uses `[observed]` (`dist/assets`, 2026-12-11).
− Two dependencies to keep: if Fontsource ever disappears, the files can be vendored under their OFL.
Phase B note: I-006 U-04 must ship the 20 *design* fonts (`BUNDLED_FONTS`) as files in the data folder. Taking their WOFF2 files from the
same Fontsource packages is the suggested route, but that is I-006's decision (tech-selection checklist, then record it).
Revisit if the owner changes the window's look.
