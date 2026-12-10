# Spike findings: can Spotify be fully recoloured on this PC? (I-001)

*Explanation · 2026-12-10 · Spotify desktop **1.3.13.2972**, Spicetify **2.46.7** · everything here is **version-fragile**: re-check after a Spotify update.*

## How the spike was run
- Theme files: [`spike/ThemeStudioSpike/`](../../spike/ThemeStudioSpike/): `color.ini` gives every role a loud, distinct colour; `user.css` wires Spotify's own colour tokens to those roles.
- Applied with `spicetify config current_theme ThemeStudioSpike color_scheme spike` then `spicetify apply` (exit 0).
- **Spotify is blocked for Claude's screen tools by policy** (no override exists), so the owner took the screenshots and pasted them into the chat. They weren't saved as files,
  so the colours below are judged by eye (`[observed]` = clearly visible; `[inferred]` = likely, colour judged approximately).

## Finding 1: `color.ini` alone recolours almost nothing on Spotify 1.3.13
`[observed]` in the patched `%APPDATA%\Spotify\Apps\xpui` files (read-only):
- Spotify paints its UI through its own design tokens ("Encore"), e.g. `--background-base`, `--text-base`, `--text-subdued`, `--essential-bright-accent`.
  They're defined with hard-coded hex in `xpui-snapshot.css` under `.encore-dark-theme` and a set of "colour sets" (`.encore-base-set`, `.encore-app-frame-set`, `.encore-bright-accent-set`, …).
- Spicetify's colour replacement rewired only **5 rules** in `xpui-snapshot.css` to `var(--spice-*)`. The tokens themselves stay stock.
- Spicetify still generates `colors.css` with every `--spice-<role>` and `--spice-rgb-<role>` (r,g,b) variable from our `color.ini`.

**Consequence (design rule for the renderer, I-002 U-04):** our generated `user.css` must contain a **token bridge**: CSS that sets the Encore tokens to
`var(--spice-…)`. Section 1–3 of the spike's `user.css` is that bridge and is the template for `render.ts`.

## Finding 2: with the token bridge, every checked screen is recoloured
No stock Spotify green was visible on any of the 7 screenshots `[observed]`.

| Screen | What we saw | Role(s) responsible |
|---|---|---|
| Top bar (window frame, nav buttons area) | navy | `sidebar` via `.encore-app-frame-set` `[observed]` |
| Library panel (left) and main content | purple | `main` via base set `--background-base` `[observed]` (**not** `sidebar`) |
| Titles, names, headings | yellow | `text` `[observed]` |
| Artist names, "Playlist • …", durations, icons | cyan | `subtext` `[observed]` |
| Player bar (bottom) | brown | `player` (spike `user.css` section 4) `[observed]` |
| Play button in player bar, progress bar fill, volume fill, toggle knobs | yellow | `text` (Spotify uses `--essential-base` = text colour for these) `[observed]`. *Since the M1 check (2026-12-11) the player bar's play/pause button is given `button` instead, at the owner's request.* |
| Big play button on a playlist, shuffle-on, saved ✓ ticks, settings toggles (on), "speaker" now-playing icon | orange | `button` via bright-accent set / `--essential-bright-accent` `[observed]` |
| Settings toggles (off) | lavender | `button-disabled` via `--essential-subdued` `[observed]` |
| Right-click menu, search box, home button circle, settings drop-downs | teal-blue | `main-elevated` via `--background-elevated-base` `[inferred]` |
| Search suggestions drop-down | brown | `highlight-elevated` `[inferred]` |
| Filter chips (Playlists, Podcasts), home shortcut tiles | purple tinted by the text colour | `--background-tinted-*` = text at 10–21 % opacity `[observed]` |
| Active chip ("All") | yellow pill, dark label | `text` as background (Spotify inverts the active chip) `[observed]` |
| Selected / playing row in the library | slightly lighter purple | `highlight` or tinted `[inferred]` |
| Unavailable tracks | dimmed text | Spotify applies opacity; follows `text`/`subtext` `[observed]` |

## Finding 3: some areas take their colours from the album art, by Spotify's design
These are not stock green, but they **don't follow the theme** `[observed]`:
- **Lyrics view**: background and lyric lines come from the current track (dark red background, white and pink lines on the test track).
- **Now Playing panel**: the top card (cover, title) is shaded from the album art; the "Lyrics preview" card too.
- **Playlist / album header**: a gradient from the cover art (blue on the test playlist).
- **Home header**: a gradient from the featured content.

Whether to override these is a *look* decision for the owner (keep the album-art colours, or force theme colours). It's asked during the design prototypes (I-002 U-09).
**Decided:** the owner chose "follow my theme" (owner log, prototype picks). `render.ts` section 5 overrides these areas (I-002 U-04); the exact
selectors are `[inferred]` and get checked on real Spotify at the M1 acceptance check.

## Finding 4: things to keep in mind for the renderer
- `color.ini` hex is written **without `#`** (Spicetify's own default theme does this; Spicetify adds `#` in `colors.css`) `[observed]`.
- Role keys confirmed: exactly the 18 in [colour-roles](../reference/colour-roles.md) (`colors.css` lists all of them) `[observed]`. Closes R7.
- Spotify uses the **text colour as a background** in places (active chip, player play button, progress fill, toggle knobs). So "label on text-coloured background"
  must stay readable too: the engine needs a rule for it (dark text on a light `text` pill is what Spotify does; our `main` colour works as that label).
- One hashed class (`.j8oFhNN4kf7WmRXv9rNf` in `dwp-now-playing-bar.css`) re-defines the accent as hard-coded green. The spike overrides it;
  hashed classes change with every Spotify release, so the renderer keeps such overrides in one clearly marked, optional block.
- ~200 other hard-coded `#1ed760` greens exist in chunk files for rarer screens (e.g. some badges and promos). None showed up on the 7 screens.
  They're a known, accepted gap (risk R1 residue).

## Finding 5: a photo wallpaper works (I-001 U-04)
Built by [`spike/build-wallpaper-spike.ps1`](../../spike/build-wallpaper-spike.ps1) from [`wallpaper.template.css`](../../spike/wallpaper.template.css) and a generated
960×600 test picture ([`spike/wallpaper-test.jpg`](../../spike/wallpaper-test.jpg), 72 KB → `user.css` 99 KB). Owner's screenshots of Home, a playlist and the right-click menu `[observed]`:

- **The picture shows, blurred, behind the library panel, the main view, the player bar and (faintly) the top bar.** Stripes and circles are recognisable through the purple panels.
- Delivered as a **data URI** in `user.css`; no file access needed. Closes R6 (local file paths weren't needed, so they weren't tested).
- Blur: `backdrop-filter: blur(12px)` on `.Root__top-container` blurs the `<body>` background for every panel at once. Strength was fine at 12 px on a 960 px picture.
- Translucency comes from the token bridge using `rgba(var(--spice-rgb-<role>), alpha)`: `main` 0.55, `sidebar` frame 0.30, `player` 0.70, `highlight` 0.70.
  The alpha is exactly the future **dim** slider.
- Menus stay solid (`main-elevated` not made translucent), which keeps them readable. Hover rows in menus show `highlight-elevated` (brown) `[observed]`, confirming that mapping.
- The selected track row turned gold: the text colour at 21 % (`--background-tinted-press`) `[inferred]`.
- **Not see-through:** the playlist header (Spotify's own cover-art gradient, solid) and the Now Playing top card (album art). Same album-art areas as finding 3.
- **Readability risk confirmed:** where the bright yellow circle sits behind yellow text (Home, "Made For" row) contrast visibly drops. This is exactly rule C6
  (check text against the lightest photo colour under the dim overlay); the engine must enforce it.

**Selectors used (version-fragile, Spotify 1.3.13.2972):** `body`, `.Root__top-container`, `.Root__nav-bar`, `.Root__now-playing-bar`, `.main-nowPlayingBar-nowPlayingBar`,
`.encore-dark-theme`, `.encore-base-set`, `.encore-app-frame-set`, `.encore-muted-accent-set`, `.encore-bright-accent-set`. The stable-looking `Root__*` and `encore-*` names are preferred;
the one hashed class (finding 4) is optional.
