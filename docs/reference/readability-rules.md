# Reference: readability rules

*Reference · **normative**. C1–C5: `src/engine/contrast.ts` (`contrast.test.ts`). C6: `src/engine/wallpaper.ts` (`wallpaper.test.ts`), because it needs the photo-filter model. Changing a threshold needs an ADR.*

Contrast is the WCAG 2.x ratio `(L1 + 0.05) / (L2 + 0.05)` on relative luminance.

| # | Foreground | Background(s) | Minimum ratio |
|---|---|---|---|
| C1 | `text` | `main`, `sidebar`, `player`, `card`, `main-elevated` | **7.0** |
| C2 | `subtext` | `main`, `sidebar`, `player`, `card` | **4.5** |
| C3 | `button` | `main`, `player` | **3.0** (non-text UI component) |
| C4 | label on `button` (the engine picks black or white, whichever is higher: `labelOn`) | `button` | **4.5** (always met: the worst case, where black and white tie, is ≈ 4.58) |
| C5 | `text` | `highlight`, `selected-row` background tint, checked at **full strength** (any translucent tint over `main` only adds contrast with `text`, so full strength is the worst case whatever opacity Spicetify uses) | **4.5** |
| C6 | `text` **and** `subtext`, wallpaper on | every colour extracted from the photo, after the look's filter, under every layer text sits on: the frame (`sidebar` at `dim`), the main panel (the Now Playing panel is the same layer), the player bar and hover rows (the Now Playing cards are a weaker tint of the same colour, 0.45 of `highlight`, so they sit between two checked layers); film grain at both extremes (black and white at its strength), Faded's vignette at none and full | **7.0** (`text`), **4.5** (`subtext`) |
| C6g | `text` **and** `subtext`, background gradient on (ADR-0024) | the gradient's colours and the blends between them, under the same layers as C6 (no filter, grain or vignette). Fix: only the cover rises (`readableDim`, up to fully covered); colours never change | **7.0** (`text`), **4.5** (`subtext`) |
| C7 | `text` **and** `subtext`, glass menus on | the menu colour (`main-elevated`, plus the accent wash for Tinted) composited at the menu's opacity over each design colour that can sit behind it (`main`, `sidebar`, `player`, `highlight`, `card`, `selected-row`; the photo is already kept readable by C6) | **7.0** (`text`), **4.5** (`subtext`). Fix: the engine makes the menu less see-through (`readableClarity`); it never changes colours. Artwork behind a menu cannot be modelled, so a menu is always at least 15 % opaque |
| C7b | Glass and tinted buttons (I-016) | words on glass and tinted buttons use the C7 rule and colour (tinted: with the 18 % accent wash counted); the glass play button keeps the accent and its icon is black or white, whichever reads better on the mix over the player; a chosen filter pill is the accent (glass: at least 0.7 opacity) with black or white words, whichever reads better on it (ADR-0023) | as C7; icon ≥ 3:1 |

## Fixing algorithm

*Implemented by `enforceReadability(colours, mode)` in `src/engine/contrast.ts` (I-002 U-02).*

1. Evaluate all rules, in the order C1, C2, C3, C5, each background in table order. If any fails:
2. Move **only the OKLCH L** of the foreground in steps of 0.01: **lighter in dark mode, darker in light mode**
   (hue and chroma are kept; the screen may lower chroma at very high or low L).
3. If the foreground reaches L = 1 (dark) or 0 (light), i.e. pure white or black, and still fails, move the
   background's L the other way.
4. Repeat whole passes over all rules until nothing changes (at most 20 passes).
5. Record one plain-language note per changed colour (`Adjustment.note`, stored in `theme.adjustments`), naming the
   first rule and colour that caused it.
6. Safety bound: 200 steps per pair per pass (100 foreground + 100 background steps always reach 21:1).
   Any pair still failing is returned in `unresolved`; a theme with unresolved pairs must not be applied.

**Why one direction per mode, not "away from this background":** found by the 300-scheme property test (bolt log
I-002 U-02). With per-pair directions, secondary text that starts darker than the background pushes the
background lighter while main text needs it darker, so the fix never settles. With one direction for all
foregrounds and the opposite for all backgrounds, every move helps every rule. Thresholds are unchanged.

## C6 fixing algorithm (wallpaper)

*Implemented by `enforceWallpaperReadability(colours, mode, look, photoColours)` in `src/engine/wallpaper.ts` (I-004 U-02).*

1. **Darken first:** raise `dim` in whole percents, never below the owner's own setting and never above 90 %. The owner chose
   "readability can force darker" (visual-design.md §3); the note says by how much: "The wallpaper was darkened to 68 % so text stays readable over the photo."
2. **Then the text:** if 90 % is not enough, move `text`, then `subtext`, lighter (dark themes) or darker (light themes), lightness only.
3. Anything still failing is returned in `unresolved` (a theme with unresolved pairs must not be applied).

Both searches halve the range each time (about 7 checks instead of up to 100). **Why checking a few colours is enough:** text in a dark theme
can only reach 7:1 (or 4.5:1) against *darker* backgrounds, and in a light theme against lighter ones, so readability only moves one way as a
background gets lighter or darker. Checking the extremes (each photo colour, grain black and white, vignette none and full) covers
everything in between `[inferred]`. Blur only averages photo colours, so it can't create a colour outside them `[inferred]`.
**Film grain** is opaque grey noise at `grain × 0.2` opacity: it sits above the darken layer, so darkening can't cancel it; the cap keeps
even full grain fixable (found by the property test, `regression: full-strength grain …`).
## Part colours (I-006 U-01)

*Implemented by `enforcePartReadability(parts, colours, mode)` in `src/engine/partStyles.ts`; each part's background and minimum are in
[parts.md](parts.md).* A colour the owner picks for one part follows the same rules as the scheme: main-text parts reach **7:1** on what they
sit on (C1), secondary-text parts (artist names, song lengths) **4.5:1** (C2), icons and the play button **3:1** (C3; the play button's
label is black or white, C4). A surface colour (cards, tiles, menus, player bar…) must keep main text at 7:1 and secondary text at 4.5:1
on it. Only lightness moves: text away from its background, a surface away from its text, with a plain-language note
("Song titles colour made lighter so it reads clearly on the background."). The renderer applies the same fix again when it writes CSS.
## Test vectors (must stay green)

*Vectors 1–3 are tests in `scheme.test.ts` (I-002 U-03). Vector 4 is `a white photo with no darkening: darkens the wallpaper just enough` in `wallpaper.test.ts`,
along with a 300-case property test over random themes, photos, looks and grain. Every rule C1–C5 is tested directly in `contrast.test.ts`.*

- Seed `#1db954` (Spotify green), dark: no adjustments needed.
- Seed `#ffff00` (pure yellow), dark: `button` keeps hue ≈ 110° and passes C3/C4.
- Seed `#808080`, light: C1–C5 pass.
- A photo that's 100% white `#ffffff`, wallpaper on, dim 0, dark theme: C6 raises `dim` to the smallest readable value and says so. Never unreadable.
