# Reference: theme file format

*Reference · version 1 ([ADR-0015](../adr/0015-theme-file-format-v1.md)) · source of truth in code: `src/engine/theme.ts`
(`Theme` type, `parseTheme` validator, `migrateTheme`, `serialiseTheme`). Keep both in sync; tests in `theme.test.ts`.*

Saved at `%APPDATA%\ThemeStudio\themes\<id>.json`. UTF-8, pretty-printed (2 spaces), final newline, one design per file.
Photos, fonts and icons used by a design are copied into Morphfy JS Atelier's data folder (`images/<sha256>.jpg`,
`assets/fonts/…`, `assets/icons/…`), so a design survives the original file being moved or deleted.

```jsonc
{
  "schemaVersion": 1,
  "id": "midnight-7f3a",            // lowercase words joined by "-" + "-" + 4 hex chars; also the color.ini section name
  "name": "Midnight",               // 1–40 characters, one line (it is written into file comments)
  "builtIn": false,                 // optional; true only for shipped templates; never written to disk
  "source":                         // where the design started; one of:
    { "kind": "colour", "seed": "#3a5bd9", "fill": "deep" },          // fill: deep | rich (dark) | light
    // { "kind": "template", "templateId": "neon-nights", "seed": "#ff00aa" }   (seed optional)
    // { "kind": "photo", "image": "images/ab12….jpg", "accentIndex": 2 }        (accentIndex 0–15)
  "mode": "dark",                   // "dark" | "light"
  "colours": {                      // every role required, "#rrggbb" (stored lowercase); see colour-roles.md
    "text": "#…", "subtext": "#…", "main": "#…", "main-elevated": "#…",
    "highlight": "#…", "highlight-elevated": "#…", "sidebar": "#…", "player": "#…",
    "card": "#…", "shadow": "#…", "selected-row": "#…", "button": "#…",
    "button-active": "#…", "button-disabled": "#…", "tab-active": "#…",
    "notification": "#…", "notification-error": "#…", "misc": "#…"
  },
  "wallpaper": {                    // optional
    "enabled": true,
    "image": "images/ab12….jpg",    // inside Morphfy JS Atelier's folder (see "Paths" below)
    "blur": 16,                     // px, 0–64 (default 16)
    "dim": 0.55,                    // 0–0.9, opacity of the darkening overlay (default 0.55; rule C6 may raise it)
    "filter": "original",           // original | black-and-white | duotone | vivid | faded
    "grain": 0                      // 0–1 film grain strength: grey noise drawn at grain × 20 % opacity (readability-rules.md C6)
  },
  "menus": {                        // optional (ADR-0021); absent = Normal, the design renders exactly as before
    "style": "frosted",             // "normal" | "frosted" | "tinted"
    "clarity": 0.45,                // 0–0.85: how see-through the menus are (the engine may lower it for readability, rule C7)
    "blur": 14                      // px, 0–40; used by "frosted" only
  },
  "hoverLabels": "solid",           // optional (ADR-0026): "solid" | "frosted"; absent = Spotify's own hover labels
  "buttons": {                      // optional (ADR-0022); absent = every button solid
    "glass": ["player"],            // which groups are glass: "top-bar" | "library" | "player", each once
    "tinted": ["library"],          // optional (ADR-0027): which groups are tinted; same names, none that is also in glass
    "clarity": 0.45,                // 0–0.85: how see-through (the engine may lower it for readability, rule C7)
    "blur": 14                      // 0–40 px, glass only
  },
  "gradient": {                     // optional (ADR-0024); absent = plain background. A photo wallpaper, when on, shows instead
    "colours": ["#130f40", "#c724b1"], // 2–4 colours, from the start of the fade to its end
    "angle": 160,                   // CSS degrees, 0–360 (90 = left to right, 180 = top to bottom)
    "dim": 0.2                      // 0–0.9: how much the frame colour covers it (the engine covers more when text needs it, rule C6)
  },
  "parts": {                        // per-part looks; keys = part ids from src/engine/parts.ts; every field optional
    "song-titles": {
      "font": "inter",              // an id from "fonts" below
      "size": 15,                   // px, 6–120
      "weight": 700,                // 100, 200 … 900
      "colour": "#ffeecc",
      "radius": 6,                  // px, 0–999 (999 = pill)
      "spacing": 4,                 // px, 0–64
      "border": { "width": 1, "colour": "#334455", "style": "solid" },      // width 0–16; solid | dashed | dotted
      "shadow": { "x": 0, "y": 2, "blur": 8, "colour": "#000000", "opacity": 0.4 },  // x/y −64…64, blur 0–128, opacity 0–1
      "glow": { "blur": 12, "colour": "#ff00aa", "opacity": 0.6 },
      "from": "neon-nights",        // template this style was copied from (informational)
      "force": true                 // optional (ADR-0019): beat any Spotify rule for this part, reaching everything inside text and icons; default false
    },
    "lyrics": { "off": true }       // no per-part styling here: Spotify's own font/size/shape; colours still follow the theme
  },
  "fonts": [                        // fonts the parts use
    { "id": "inter", "family": "Inter", "source": "bundled", "file": "assets/fonts/inter.woff2", "weights": [400, 700] },
    { "id": "segoe-ui", "family": "Segoe UI", "source": "windows", "weights": [400] }   // windows fonts need no file
  ],                                // source: bundled | windows | google | upload
  "icons": {                        // keys = icon ids from src/engine/icons.ts
    "play": { "asset": "pack:rounded/play", "mode": "mask" },          // mask = shape in the theme colour
    "logo": { "asset": "assets/icons/my-logo.png", "mode": "picture" } // picture = shown as it is
  },
  "adjustments": ["Secondary text made lighter so it reads clearly on the background."],  // from the engine, shown in the UI
  "createdAt": "2026-12-10T12:00:00Z",
  "updatedAt": "2026-12-10T12:00:00Z"
}
```

## Ids
- **Part ids** (`src/engine/parts.ts`): `everything` (default for all text), `song-titles`, `artist-names`, `durations`, `big-headings`,
  `headings`, `library-names`, `card-titles`, `tile-titles`, `play-button`, `round-buttons`, `player-bar`, `now-playing-title`,
  `search-box`, `chips`, `cards`, `tiles`, `panels`, `context-menu`, `lyrics`, `settings-text`, `nav-bar`.
- **Icon ids** (`src/engine/icons.ts`): `logo`, `play`, `pause`, `next`, `previous`, `shuffle`, `repeat`, `heart`, `saved`, `home`,
  `search`, `library`, `queue`, `lyrics`, `volume`, `now-playing-view`.
- Ids are **only ever added**, never renamed or removed (ADR-0015).

## Paths
`wallpaper.image`, `source.image` and `fonts[].file` must be `images/…` or `assets/…` with plain names (letters, digits, `.`, `_`, `-`);
icon files must be under `assets/`. No `..`, drive letters, leading `/`, backslashes or web addresses. The Rust shell resolves them
inside `%APPDATA%\ThemeStudio` only.

## How fonts reach Spotify (I-006 U-02)
Only fonts that a switched-on part **able to change its font** names are used (`usedFonts`, `src/engine/fonts.ts`). Windows fonts are
written by name; every other used font is embedded in `user.css` as an `@font-face` with a base64 data URI (WOFF2, WOFF, TTF or OTF; the
adapter reads the file and passes it to `renderSpicetifyTheme(theme, { fonts })`), `font-display: block` and the weight range from
`weights`. Font names are reduced to letters, digits, spaces and `_ . ' + & -` before they reach the CSS. A design whose `user.css` would
pass 1.5 MB is refused: "This design is too big for Spotify (… MB; the limit is 1.5 MB). Use fewer fonts or icons, or a smaller photo."

## How icons reach Spotify (I-007 U-01)
Each set icon is drawn over Spotify's own (hidden) one, as a stencil in the button's colour (`mask`) or as a full-colour picture
(`picture`); see [icons.md](icons.md). The adapter passes the pictures as base64 SVG, PNG or WebP data URIs
(`renderSpicetifyTheme(theme, { icons })`); anything else is refused. An icon Spotify gives no stable place yet (Now Playing view) is kept in
the file but drawn nowhere.

## Rules
- Unknown fields are preserved on save (forward compatibility).
- `parseTheme` returns **every** problem at once, in plain words (e.g. `colours.subtext is missing.`).
- A file that fails validation is **not deleted**. It's listed as "damaged" in My themes, with a Delete button.
- A file from a newer Morphfy JS Atelier is refused with advice to update; nothing is changed.
- `schemaVersion` bumps only for breaking changes, and needs a migration step in `migrateTheme` (`src/engine/theme.ts`), a test and an ADR.
