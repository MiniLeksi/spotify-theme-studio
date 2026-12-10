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

All part rules use `!important` (the owner's choice for a part must beat Spotify's own text styles), and text parts also style
their children (`X, X *`), where Spotify often puts the text itself. Properties a part doesn't allow are never written, even if a
file contains them. Colours are made readable again when the CSS is written, so a hand-edited file can't produce unreadable text.

| Id | Name the owner sees | Kind | Selectors | Can change | Sits on | Minimum |
|---|---|---|---|---|---|---|
| `everything` | Everything (default for all text) | text | `.Root__top-container` | font, weight | main | 7 |
| `song-titles` | Song titles | text | `.main-trackList-rowTitle` | font, size, weight, colour, shadow, glow | main | 7 |
| `artist-names` | Artist names | text | `.main-trackList-rowSubTitle` | font, size, weight, colour, shadow, glow | main | 4.5 |
| `durations` | Song lengths | text | `.main-trackList-rowDuration` | font, size, weight, colour, shadow, glow | main | 4.5 |
| `big-headings` | Big headings (playlist and album names) | text | `.main-entityHeader-title` | font, size, weight, colour, shadow, glow | main | 7 |
| `headings` | Section headings | text | `.main-shelf-title` | font, size, weight, colour, shadow, glow | main | 7 |
| `library-names` | Names in Your Library | text | `.main-yourLibraryX-listRowTitleLink` | font, size, weight, colour, shadow, glow | main | 7 |
| `card-titles` | Card titles | text | `.main-cardHeader-text` | font, size, weight, colour, shadow, glow | card | 7 |
| `tile-titles` | Shortcut tile titles | text | `.view-homeShortcutsGrid-name` | font, size, weight, colour, shadow, glow | highlight (a slightly harsher stand-in for the tile tint) | 7 |
| `play-button` | Big play button | button | `.main-playButton-PlayButton` | colour, radius, border, shadow, glow | main | 3 |
| `round-buttons` | Round buttons | icon | `.main-playPauseButton-button`, `.main-skipBackButton-button`, `.main-skipForwardButton-button`, `.main-shuffleButton-button`, `.main-repeatButton-button` | colour, shadow, glow | player | 3 |
| `player-bar` | Player bar | surface | `.Root__now-playing-bar`, `.main-nowPlayingBar-nowPlayingBar` | colour, radius, spacing, border, shadow, glow | player | 7 |
| `now-playing-title` | Song title in the player bar | text | `.main-trackInfo-name` | font, size, weight, colour, shadow, glow | player | 7 |
| `search-box` | Search box | surface | `.main-globalNav-searchInputContainer` | colour, radius, spacing, border, shadow, glow | main-elevated | 7 |
| `chips` | Filter chips | surface | `.main-home-filterChipsSection button` | colour, radius, spacing, border, shadow, glow | highlight | 7 |
| `cards` | Cards | surface | `.main-card-card` | colour, radius, spacing, border, shadow, glow | card | 7 |
| `tiles` | Shortcut tiles | surface | `.view-homeShortcutsGrid-shortcut` | colour, radius, spacing, border, shadow, glow | highlight | 7 |
| `panels` | Panels | surface | `.Root__main-view`, `.Root__nav-bar`, `.Root__right-sidebar` | radius, border, shadow, glow | main | 7 |
| `context-menu` | Right-click menu | surface | `.main-contextMenu-menu` | colour, radius, spacing, border, shadow, glow | main-elevated | 7 |
| `lyrics` | Lyrics | text | `.lyrics-lyricsContent-lyric` | font, size, weight, shadow, glow | main | 7 |
| `settings-text` | Settings text | text | `.x-settings-container` | font, size, weight, colour, shadow, glow | main | 7 |
| `nav-bar` | Top bar | surface | `.Root__globalNav` | colour, radius, spacing, border, shadow, glow | sidebar | 7 |

**Evidence:** every class exists in the recorded list `[observed]` (test). That each selector styles exactly the part named is
`[inferred]` from the class names; it is checked on real Spotify at the M1 acceptance check. Weakest guesses: `chips` (the chip class
itself is hashed, so its container's buttons are used) and `play-button` (Spotify may draw the green circle on an inner element).
