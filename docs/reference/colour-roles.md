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
| `selected-row` | Spicetify's rules only (rare) | — | Accent, lighter |
| `button` | Big play button, shuffle-on, saved ✓, toggles (on), now-playing icon, accent text | bright-accent set `--background-base`, `--text-bright-accent`, `--essential-bright-accent`, `--*-positive` | Accent |
| `button-active` | Pressed / hovered primary button | bright-accent set `--background-highlight`/`-press` | Accent, +L |
| `button-disabled` | Toggles (off), subdued essentials | `--essential-subdued` | Surface hue, mid L, low C |
| `tab-active` | Spicetify's rules only | — | `highlight` |
| `notification` | Info toasts and announcement text | `--text-announcement`, `--essential-announcement` | Accent hue, mid L |
| `notification-error` | Error toasts, negative text | `--text-negative`, `--essential-negative` | Fixed red hue, mid L |
| `misc` | Decorative subdued lines | `--decorative-subdued` | Accent, low C |

Also derived from `text` (not a role): the tinted backgrounds `--background-tinted-base/-highlight/-press` = `text` at 10 % / 14 % / 21 % opacity
(chips, home shortcut tiles).

**Not themed (Spotify colours them from the album art):** lyrics view, the top card of the Now Playing panel, playlist and album header gradients, the Home header.

Light mode mirrors the L values: surfaces high, text low.
