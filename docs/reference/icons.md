# Reference: the icon catalogue

*Reference · source of truth: `ICON_CATALOGUE` in `src/engine/icons.ts` (I-007 U-01). `tests/integration/render-selectors.test.ts` checks
every class, test id and shape against what was recorded from Spotify 1.3.13.2972, and `tests/integration/docs-icons.test.ts` checks that
this page lists every icon with exactly its selectors.*

Ids are permanent (ADR-0015). Each selector points at the `<svg>` Spotify draws the icon with.

**How an icon is replaced** (`renderIcons`, section 10 of `user.css`): Spotify's own shapes inside the element are hidden
(`visibility: hidden`, so the button keeps its size and place), and the owner's picture fills the same box, scaled to fit:

| Mode | Drawn as | Colour |
|---|---|---|
| Stencil (`mask`) | a stencil: `mask: url(…)` over `background-color: currentColor` | the colour Spotify gives that button (theme text colour, hover, active green), like the original |
| Picture (`picture`) | `background: url(…)` | the picture's own colours |

**Which mode an upload gets** (`Icons.tsx`, `isDrawing` in `iconPainter.ts`): a JPG, PNG or WebP keeps its own colours (`picture`).
Only a plain drawing, one black, white or grey shape on a see-through background, takes the button's colour (`mask`), and only while
**Colour it like my theme** is ticked. SVG and online-library icons follow the box. The box shows how the current picture is drawn and
changing it redraws it at once.

**On the shortcut** (`IconPainter.toPng`): a photo fills a rounded square; the owner's own picture with see-through parts takes the whole
icon with **nothing behind it**; a pack's line drawing (no upload) sits at 70 % on a rounded square in the design colours, so it can be
seen on the Desktop.

**The Icons menu** (`src/ui/iconGroups.ts`): Player buttons (open at first), Save, queue and sound, Top and side, Desktop shortcut.
One row per icon: picture, name (opens its choices under the row) and the on/off box.
Desktop shortcut holds one icon, so opening it opens that icon's choices too: picture and shortcut buttons are **one box**.
The file control is drawn as the app's own button and the box names the file picked. An icon Spotify gives no hook for shows
its name with the reason under it, and no controls.

Pictures arrive as base64 `data:image/svg+xml|png|webp` URIs (the adapter reads the file or the pack); anything else is refused, so
nothing can slip into the CSS through them. If a selector reaches a wrapper rather than the `<svg>` itself, the same rules still work: the
wrapper hides its contents and draws the picture in its own box.

**Where the markers come from** `[observed]`: Spicetify keeps an untouched unpacked copy of Spotify's interface
(`%APPDATA%\spicetify\Extracted\Raw\xpui`). It was **read** (never changed) to record `testids.txt` (327 `data-testid` values) and
`icon-paths.txt` (the first characters of the play and pause shapes, not the artwork itself) next to `classes.txt` in `tests/fixtures/spotify-1.3.13.2972/`. Play and pause share one
button and a translated label, so they are told apart by the start of the shape Spotify draws (`path[d^="…"]`), which works in any
language.

| Id | Name the owner sees | Selectors |
|---|---|---|
| `logo` | Spotify logo | `.Root__globalNav a[href="/"] svg` |
| `play` | Play | `[data-testid="control-button-playpause"] svg:has(path[d^="M3 1.713"], path[d^="m7.05 3.606"])`, `[data-testid="play-button"] svg:has(path[d^="M3 1.713"], path[d^="m7.05 3.606"])` |
| `pause` | Pause | `[data-testid="control-button-playpause"] svg:has(path[d^="M2.7 1a.7.7"], path[d^="M5.7 3a.7.7"])`, `[data-testid="play-button"] svg:has(path[d^="M2.7 1a.7.7"], path[d^="M5.7 3a.7.7"])` |
| `next` | Next | `[data-testid="control-button-skip-forward"] svg` |
| `previous` | Previous | `[data-testid="control-button-skip-back"] svg` |
| `shuffle` | Shuffle | `[data-testid="control-button-shuffle"] svg` |
| `repeat` | Repeat | `[data-testid="control-button-repeat"] svg` |
| `heart` | Save (heart / plus) | `.main-nowPlayingWidget-plusButtonWrapper button[aria-checked="false"] svg`, `.main-trackList-rowAddToPlaylistButton[aria-checked="false"] svg` |
| `saved` | Saved (filled heart / tick) | `.main-nowPlayingWidget-plusButtonWrapper button[aria-checked="true"] svg`, `.main-trackList-rowAddToPlaylistButton[aria-checked="true"] svg` |
| `home` | Home | `.main-globalNav-navLink svg` |
| `search` | Search | `.main-globalNav-searchSection .main-globalNav-link-icon` |
| `library` | Your Library | (none yet) |
| `queue` | Queue | `[data-testid="control-button-queue"] svg` |
| `lyrics` | Lyrics | `[data-testid="lyrics-button"] svg` |
| `volume` | Volume | `[data-testid="volume-bar-toggle-mute-button"] svg` |
| `now-playing-view` | Now Playing view | (none yet) |

**Evidence:** every class, test id and shape exists in the recorded lists, classes among those Spotify really puts on elements
(`live-classes.txt`) `[observed]` (test). That each selector reaches exactly the icon named is `[inferred]` from Spotify's code: Claude
may not look at the owner's Spotify, so only the owner can confirm it.

What the desktop Spotify 1.3.13.2972 does not have (read in its code, 2026-12-13):

- **Spotify logo:** only the web player draws one in its top bar. In the desktop app the chosen logo matters for the **shortcut**
  alone; the Icons screen says so.
- **Your Library:** the header holds the words only, so the icon is shown as not available.
- **Now Playing view:** no stable class, test id or unique shape. Ids stay, so a later Spotify version can map both.
