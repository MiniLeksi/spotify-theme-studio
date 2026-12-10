# Reference: colour roles

*Reference · key names follow Spicetify's `color.ini` (verified in the I-001 spike on Spotify 1.3.13 + Spicetify 2.46.7, see [spike-findings](../explanation/spike-findings.md)).
"Where it shows" is **observed** on the owner's PC unless marked `[inferred]`. It only holds because our `user.css` bridges Spotify's own colour tokens to these roles (spike finding 1).*

| Role (`color.ini` key) | Where it shows in Spotify (observed) | Spotify token(s) our `user.css` maps to it | Generated from |
|---|---|---|---|
| `text` | Titles, names, headings; **also** used as a fill: play button in the player bar, progress and volume fill, toggle knobs, active filter chip | `--text-base`, `--essential-base`, `--decorative-base` | Surface hue, very high L (dark mode) |
| `subtext` | Artist names, "Playlist • …" lines, durations, most icons | `--text-subdued` | Same hue, lower L than `text` |
| `main` | Main content **and** the library panel background | `--background-base` (base set) | Surface hue, very low L |
| `main-elevated` | Right-click menu, search box, round nav buttons, drop-downs `[inferred]` | `--background-elevated-base` | `main` + small L step |
| `highlight` | Hover / selected row background `[inferred]` | `--background-highlight`, `--background-press` | `main` + medium L step |
| `highlight-elevated` | Hover on raised surfaces, search suggestions drop-down `[inferred]` | `--background-elevated-highlight`, `--background-elevated-press` | `main-elevated` + medium L step |
| `sidebar` | **Window frame** (top bar, gaps between panels), not the library panel | `--background-base` in `.encore-app-frame-set` / `.encore-muted-accent-set`; `body` | `main` − small L step |
| `player` | Bottom player bar | direct rule on `.Root__now-playing-bar` | `sidebar` (same) |
| `card` | Card hover background (Spicetify's own rule) | `.main-card-card:hover` (Spicetify) | `main` + small L step |
| `shadow` | Card and button shadows | Spicetify's rules | Near-black, surface hue |
| `selected-row` | Spicetify's rules only (rare) | — | Accent hue, **dark** tint in dark themes (light tint in light themes), so `text` stays readable on it (rule C5) |
| `button` | Big play button, the player bar's play/pause button (owner, M1 check), shuffle-on, saved ✓, toggles (on), now-playing icon, accent text | bright-accent set `--background-base`, `--text-bright-accent`, `--essential-bright-accent`, `--*-positive` | Accent |
| `button-active` | Pressed / hovered primary button | bright-accent set `--background-highlight`/`-press` | Accent, +L |
| `button-disabled` | Toggles (off), subdued essentials | `--essential-subdued` | Surface hue, mid L, low C |
| `tab-active` | Spicetify's rules only | — | `highlight` |
| `notification` | Info toasts and announcement text | `--text-announcement`, `--essential-announcement` | Accent hue, mid L |
| `notification-error` | Error toasts, negative text | `--text-negative`, `--essential-negative` | Fixed red hue, mid L |
| `misc` | Decorative subdued lines | `--decorative-subdued` | Accent, low C |

Also derived from `text` (not a role): the tinted backgrounds `--background-tinted-base/-highlight/-press` = `text` at 10 % / 14 % / 21 % opacity
(chips, home shortcut tiles).

**Album-art areas** (lyrics view, the Now Playing panel gradients, playlist and album header colour, the Home header, the top bar while
scrolling): stock Spotify colours them from the cover. By the owner's choice they **follow the theme** (visual-design.md §2): `render.ts`
section 5 paints them with `main`, lyric lines with `text` / `subtext` (so rules C1 and C2 cover them). The lyrics variables
(`--lyrics-color-*`) and these selectors are `[inferred]` from the class list. At the M1 check (2026-12-11) the lyrics background stayed stock: Spotify 1.3.13
sets the lyrics colours inline on an element with a scrambled class name `[observed]` in the unpacked xpui, so the rule also matches
`[style*="--lyrics-color-background"]` (the inline value it carries), proven in a real browser by `tests/e2e/user-css.spec.ts`.

Light mode mirrors the L values: surfaces high, text low.

## Role table (`ROLE_TABLE` in `src/engine/scheme.ts`, I-002 U-03)

*Exact copy of the code; a test checks every fill has every role. Each cell is **L, chroma**:*
- **S x**: surface family, chroma = x × min(seed chroma, 0.2), seed hue (the 0.2 cap keeps backgrounds calm for vivid seeds; tested)
- **A x**: accent family, chroma = x × seed chroma, seed hue
- **accent**: L = max(seed L, 0.68) in dark themes, min(seed L, 0.55) in light themes, so the seed is used as-is when it already stands out (Spotify green stays `#1db954`)
- **red**: fixed hue 25°, chroma 0.19, so errors always look like errors

The output then goes through `enforceReadability` (rules C1–C5). Measured: **0 of 1,000 random seeds per fill need any adjustment**
(test `the table is readable on its own…`), so one-colour designs never show readability notes.

| Role | Deep (dark, default) | Rich (dark) | Light |
|---|---|---|---|
| `text` | 0.97, S 0.03 | 0.97, S 0.05 | 0.22, S 0.08 |
| `subtext` | 0.74, S 0.06 | 0.80, S 0.15 | 0.45, S 0.10 |
| `main` | 0.17, S 0.12 | 0.26, S 0.55 | 0.96, S 0.08 |
| `main-elevated` | 0.24, S 0.14 | 0.33, S 0.55 | 0.99, S 0.05 |
| `highlight` | 0.28, S 0.16 | 0.38, S 0.60 | 0.88, S 0.16 |
| `highlight-elevated` | 0.33, S 0.18 | 0.43, S 0.60 | 0.85, S 0.18 |
| `sidebar` | 0.12, S 0.10 | 0.19, S 0.50 | 0.91, S 0.12 |
| `player` | 0.14, S 0.10 | 0.21, S 0.50 | 0.92, S 0.12 |
| `card` | 0.21, S 0.12 | 0.30, S 0.55 | 0.93, S 0.10 |
| `shadow` | 0.05, S 0.10 | 0.08, S 0.40 | 0.20, S 0.10 |
| `selected-row` | 0.36, A 0.5 | 0.40, A 0.6 | 0.86, A 0.4 |
| `button` | accent, A 1 | accent, A 1 | accent, A 1 |
| `button-active` | accent + 0.06, A 1 | accent + 0.06, A 1 | accent − 0.06, A 1 |
| `button-disabled` | 0.45, S 0.10 | 0.50, S 0.20 | 0.62, S 0.10 |
| `tab-active` | 0.28, S 0.16 | 0.38, S 0.60 | 0.88, S 0.16 |
| `notification` | 0.62, A 0.7 | 0.66, A 0.7 | 0.50, A 0.7 |
| `notification-error` | 0.62, red | 0.64, red | 0.52, red |
| `misc` | 0.50, A 0.15 | 0.55, A 0.25 | 0.65, A 0.15 |
