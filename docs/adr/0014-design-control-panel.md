# 0014. Make Theme Studio a design control panel, not only a colour themer

- Status: Accepted
- Date: 2026-12-10
- Decided by: owner (grilling session; technical consequences by Claude, flagged)
- Related: ADR-0001, ADR-0003, ADR-0005, ADR-0011, [design.md](../explanation/design.md), owner-log 2026-12-10 ("control panel" entries)

## Context
The original design restyled Spotify's **colours and wallpaper only** and listed "changing Spotify's layout, fonts or icons" as a non-goal.
During Phase A the owner asked for a **control panel for the whole design** `[observed]` (owner log). The spike showed that Spicetify's `css-map.json`
gives ~4,700 stable class names for Spotify's parts (song titles, artist lines, card titles, context menu, settings, lyrics, player bar…) `[observed]`,
so styling individual parts through `user.css` is feasible without touching Spotify's files.

## Decision
We will build Theme Studio as a design control panel. Owner choices, from the grilling:
1. Starting points stay: template, one colour, photo.
2. **Per-part editing by clicking a named part in the app's Spotify preview** (an inspector). Per part: font, size, weight, colour, corner roundness, spacing/row height, borders, shadows, glow.
3. **Fonts:** a bundled set (~20 free fonts) + fonts installed on Windows + any Google font, downloaded from inside the app.
4. **Templates are full designs** (colours + fonts + shapes + icons). They can be applied whole or in layers, edited, created, switched off per part,
   and a part's style can be copied from template A to template B with a side-by-side preview.
5. **Icons and logo:** built-in icon packs, uploads, and an online icon search, for in-app icons (play, heart, shuffle…) and the Spotify logo.
   The desktop **shortcut** icon can be changed; Spotify.exe is never modified (ADR-0001), so the running window's own icon is best effort only.
6. **Compare view** while editing: original Spotify | current version | the change being made.
7. Readability rules (ADR-0005) still apply to every text colour, including per-part overrides.
8. Build order (milestones): M1 base (one colour → Spotify) → M2 part editor → M3 templates and mixing → M4 photo → M5 icons and logo → M6 safety and the installed app.

Technical consequences decided by Claude (flagged for review):
- The **theme file format v1 is designed for all of this now** (parts, fonts, icons sections), in Phase A, so Phase B never has to change the format (ADR-0011).
- Each part is an entry in a **part catalogue** in the engine: id, plain name, the stable selectors it targets, which properties it allows. Selectors come
  from Spicetify's css-map names and Spotify's own design tokens, never from hashed class names unless marked fragile.
- Fonts and icons are **embedded in the generated `user.css` as data URIs** (Spotify's window can't be relied on to load local files; the spike proved data URIs work).
  Google fonts and online icons are downloaded once by the Rust shell and cached in `%APPDATA%\ThemeStudio\assets\`.

## Alternatives considered
| Option | Why not |
|---|---|
| Keep colours + wallpaper only | The owner explicitly wants a full design control panel |
| Point-and-click inside real Spotify (a Spicetify extension) | More fragile after Spotify updates, much more work; owner chose clicking in the preview |
| Long settings list instead of an inspector | Harder to find things; owner chose clicking in the preview |

## Consequences
+ The app does what the owner actually wants. + The theme format is stable from v1.
− Much bigger scope: six milestones instead of four; v1.0.0 moves to M6. − More surface that a Spotify update can break (R8): every part in the catalogue
needs a checked selector, and the real-Spotify acceptance checklist grows. − Network use for Google fonts and icon search (only when the owner asks for it).
Revisit if Spotify's update cadence breaks parts faster than they can be maintained.
