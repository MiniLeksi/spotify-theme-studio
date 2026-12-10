# Reference: colour roles

*Reference · key names follow Spicetify's `color.ini`. **Unverified until the I-001 spike (risk R7)**. After the spike, replace "where it shows" with what was actually observed and remove this note.*

| Role (`color.ini` key) | Where it shows in Spotify (expected) | Generated from |
|---|---|---|
| `text` | Main text, titles | Surface hue, very high L (dark mode) |
| `subtext` | Secondary text: artists, durations | Same hue, lower L than `text` |
| `main` | Main content background | Surface hue, very low L |
| `main-elevated` | Raised surfaces: menus, popups | `main` + small L step |
| `highlight` | Hover background | `main` + medium L step |
| `highlight-elevated` | Hover on raised surfaces | `main-elevated` + medium L step |
| `sidebar` | Left library panel | `main` − small L step |
| `player` | Bottom player bar | `sidebar` (same) |
| `card` | Album/playlist cards | `main` + small L step |
| `shadow` | Shadows | Near-black, surface hue |
| `selected-row` | Selected track row text / tint | Accent, lighter |
| `button` | Primary buttons, progress bar, play | Accent |
| `button-active` | Pressed / hovered primary button | Accent, +L |
| `button-disabled` | Disabled controls | Surface hue, mid L, low C |
| `tab-active` | Active tab/chip background | `highlight` |
| `notification` | Info toasts | Accent hue, mid L |
| `notification-error` | Error toasts | Fixed red hue, mid L |
| `misc` | Misc accents | Accent, low C |

Light mode mirrors the L values: surfaces high, text low.
