# Reference: readability rules

*Reference · **normative**. Enforced by `src/engine/contrast.ts`, tested in `contrast.test.ts`. Changing a threshold needs an ADR.*

Contrast is the WCAG 2.x ratio `(L1 + 0.05) / (L2 + 0.05)` on relative luminance.

| # | Foreground | Background(s) | Minimum ratio |
|---|---|---|---|
| C1 | `text` | `main`, `sidebar`, `player`, `card`, `main-elevated` | **7.0** |
| C2 | `subtext` | `main`, `sidebar`, `player`, `card` | **4.5** |
| C3 | `button` | `main`, `player` | **3.0** (non-text UI component) |
| C4 | label on `button` (the engine picks black or white, whichever is higher: `labelOn`) | `button` | **4.5** (always met: the worst case, where black and white tie, is ≈ 4.58) |
| C5 | `text` | `highlight`, `selected-row` background tint, checked at **full strength** (any translucent tint over `main` only adds contrast with `text`, so full strength is the worst case whatever opacity Spicetify uses) | **4.5** |
| C6 | `text`, wallpaper on | worst case: lightest extracted colour under the `dim` overlay | **7.0** |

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

## Test vectors (must stay green)

*Vectors 1–3 need the scheme generator and are tests in `scheme.test.ts` (I-002 U-03). Vector 4 needs the wallpaper
renderer and is a test in A11 (I-004). Every rule C1–C5 itself is tested directly in `contrast.test.ts`.*

- Seed `#1db954` (Spotify green), dark: no adjustments needed.
- Seed `#ffff00` (pure yellow), dark: `button` keeps hue ≈ 110° and passes C3/C4.
- Seed `#808080`, light: C1–C5 pass.
- A photo that's 100% white `#ffffff`, wallpaper on, dim 0: C6 forces `dim` upward or `text` darker. Never unreadable.
