# Reference: readability rules

*Reference · **normative**. Enforced by `src/engine/contrast.ts`, tested in `contrast.test.ts`. Changing a threshold needs an ADR.*

Contrast is the WCAG 2.x ratio `(L1 + 0.05) / (L2 + 0.05)` on relative luminance.

| # | Foreground | Background(s) | Minimum ratio |
|---|---|---|---|
| C1 | `text` | `main`, `sidebar`, `player`, `card`, `main-elevated` | **7.0** |
| C2 | `subtext` | `main`, `sidebar`, `player`, `card` | **4.5** |
| C3 | `button` | `main`, `player` | **3.0** (non-text UI component) |
| C4 | label on `button` (the engine picks black or white, whichever is higher) | `button` | **4.5** |
| C5 | `text` | `highlight`, `selected-row` background tint | **4.5** |
| C6 | `text`, wallpaper on | worst case: lightest extracted colour under the `dim` overlay | **7.0** |

## Fixing algorithm

1. Evaluate all rules. If any fails:
2. Move **only the OKLCH L** of the foreground away from the background's L, in steps of 0.01.
3. If the foreground hits L = 0 or 1 and still fails, move the background's L the other way.
4. Record a human-readable note per change in `theme.adjustments`.
5. Stop after 200 steps per rule (can't happen with valid input; it's a safety bound). Then fall back to pure
   white or black text and record that too.

## Test vectors (must stay green)

- Seed `#1db954` (Spotify green), dark: no adjustments needed.
- Seed `#ffff00` (pure yellow), dark: `button` keeps hue ≈ 110° and passes C3/C4.
- Seed `#808080`, light: C1–C5 pass.
- A photo that's 100% white `#ffffff`, wallpaper on, dim 0: C6 forces `dim` upward or `text` darker. Never unreadable.
