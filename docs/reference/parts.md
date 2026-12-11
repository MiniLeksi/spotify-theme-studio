# Reference: the parts catalogue

*Reference · source of truth: `PART_CATALOGUE` in `src/engine/parts.ts` (I-006 U-01). `tests/integration/render-selectors.test.ts`
checks every selector against the recorded class list of Spotify 1.3.13.2972, and `tests/integration/docs-parts.test.ts` checks
that this page lists every part with exactly its selectors.*

Ids are permanent (ADR-0015): they are only ever added. Selectors may change when Spotify updates (then the recorded class list
is renewed, see testing.md).

**Kinds** decide what "colour" means and how it is kept readable (`enforcePartReadability`, `src/engine/partStyles.ts`):

| Kind | "Colour" is | Shadow / glow drawn as | Kept readable by |
|---|---|---|---|
| text | the text colour | `text-shadow` | moving the colour's lightness until it reaches the part's minimum on its background |
| icon | the icon colour | `filter: drop-shadow` | the same, minimum 3:1 |
| button | the fill; the label is black or white, whichever reads better (C4) | `box-shadow` | the fill reaches 3:1 on its background |
| surface | the background colour | `box-shadow` | moving the surface's lightness until main text is 7:1 and secondary text 4.5:1 on it |

**Force** (ADR-0019): a part with `force: true` is written as `html body <selector>:not(#\#)` (ID-level strength); text and icons also get `… *`; `everything` becomes `html body, html body *` (whole window, pop-ups too); surfaces and buttons are forced on themselves only.

All part rules use `!important` (the owner's choice for a part must beat Spotify's own text styles), and text parts also style
their children (`X, X *`), where Spotify often puts the text itself. Properties a part doesn't allow are never written, even if a
file contains them. Colours are made readable again when the CSS is written, so a hand-edited file can't produce unreadable text.

| Id | Name the owner sees | Kind | Selectors | Can change | Sits on | Minimum |
|---|---|---|---|---|---|---|
| `everything` | Everything (default for all text) | text | `.Root__top-container` | font, weight | main | 7 |
| `song-titles` | Song titles | text | `.main-trackList-rowMainContentTitle` | font, size, weight, colour, shadow, glow | main | 7 |
| `artist-names` | Artist names | text | `.main-trackList-rowMainContentSubTitle` | font, size, weight, colour, shadow, glow | main | 4.5 |
| `durations` | Song lengths | text | `.main-trackList-duration` | font, size, weight, colour, shadow, glow | main | 4.5 |
| `big-headings` | Big headings (playlist and album names) | text | `[data-testid="entity-header"] h1` | font, size, weight, colour, shadow, glow | main | 7 |
| `headings` | Section headings | text | `.main-shelf-shelf h2` | font, size, weight, colour, shadow, glow | main | 7 |
| `library-names` | Names in Your Library | text | `[data-encore-id="listRowTitle"]` | font, size, weight, colour, shadow, glow | main | 7 |
| `card-titles` | Card titles | text | `[data-encore-id="cardTitle"]` | font, size, weight, colour, shadow, glow | card | 7 |
| `tile-titles` | Shortcut tile titles | text | `[data-testid="shortcut-background"] ~ *` | font, size, weight, colour, shadow, glow | highlight (a slightly harsher stand-in for the tile tint) | 7 |
| `play-button` | Big play button | button | `.main-playButton-PlayButton button` | colour, radius, border, shadow, glow | main | 3 |
| `round-buttons` | Round buttons | icon | `[data-testid="control-button-playpause"]`, `[data-testid="control-button-skip-back"]`, `[data-testid="control-button-skip-forward"]`, `[data-testid="control-button-shuffle"]`, `[data-testid="control-button-repeat"]` | colour, shadow, glow | player | 3 |
| `player-bar` | Player bar | surface | `.Root__now-playing-bar` | colour, radius, spacing, border, shadow, glow | player | 7 |
| `now-playing-title` | Song title in the player bar | text | `[data-testid="context-item-info-title"]` | font, size, weight, colour, shadow, glow | player | 7 |
| `search-box` | Search box | surface | `.main-globalNav-searchInputContainer` | colour, radius, spacing, border, shadow, glow | main-elevated | 7 |
| `chips` | Filter chips | surface | `[data-encore-id="chipFilter"]`, `[data-encore-id="chip"]` | colour, radius, spacing, border, shadow, glow | highlight | 7 |
| `cards` | Cards | surface | `[data-encore-id="card"]`, `.main-card-cardContainer` | colour, radius, spacing, border, shadow, glow | card | 7 |
| `tiles` | Shortcut tiles | surface | `[data-testid="shortcut-background"]` | colour, radius, spacing, border, shadow, glow | highlight | 7 |
| `panels` | Panels | surface | `.Root__main-view`, `.Root__nav-bar`, `.Root__right-sidebar` | radius, border, shadow, glow | main | 7 |
| `context-menu` | Right-click menu | surface | `[data-encore-id="menu"]` | colour, radius, spacing, border, shadow, glow | main-elevated | 7 |
| `lyrics` | Lyrics | text | `.lyrics-lyricsContent-text` | font, size, weight, shadow, glow | main | 7 |
| `settings-text` | Settings text | text | `[data-testid="settings-page"]` | font, size, weight, colour, shadow, glow | main | 7 |
| `nav-bar` | Top bar | surface | `.Root__globalNav` | colour, radius, spacing, border, shadow, glow | sidebar | 7 |

**Evidence:** every hook is checked by `tests/integration/render-selectors.test.ts` against what the owner's Spotify 1.3.13.2972 really contains
`[observed]`: class names in `live-classes.txt` (names that occur in Spotify's interface code, not just in Spicetify's css-map), `data-testid`
values (`testids.txt`) and Spotify's own component ids `data-encore-id` (`encore-ids.txt`).

**What went wrong first (M2 check, 2026-12-11):** the first catalogue used names from Spicetify's css-map (`classes.txt`), which also lists
names Spotify has since renamed (e.g. `rowTitle` is now `rowMainContentTitle`). Most parts then styled nothing, and the big play button's colour
filled the invisible square wrapper around the circle. The new test would have caught both (`regression:` tests). That each hook sits on exactly the
right element is still `[inferred]` for these, to be confirmed on real Spotify: `big-headings` (`h1` inside the entity header), `headings` (`h2` in a shelf),
`tile-titles` (the element after the tile background), `lyrics`, `settings-text` and `durations`.
