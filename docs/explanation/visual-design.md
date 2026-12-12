# Visual design: what the owner chose

*Explanation · chosen by the owner on 2026-12-10 from the prototypes in [`prototypes/`](../../prototypes/) (serve with `node prototypes/serve.mjs`, then open
http://localhost:4317). Every UI unit (I-002 U-06, I-006, I-003, I-004, I-007) follows this page. Changing a choice needs the owner's OK (log it in the owner log).*

## 1. Morphfy JS Atelier's own window: "Mixing desk" (prototype 1, option B)

**Concept:** *Morphfy JS Atelier feels like a studio mixing console, because the owner is tuning their music player.* Dark graphite hardware,
real-looking faders, (the glowing light was removed in I-014).

| Token | Value | Use |
|---|---|---|
| `--desk-900` | `#181a1d` | Header and footer strips |
| `--desk-850` | `#1b1d20` | Side panels (source list, inspector) |
| `--desk-800` | `#202226` | Window background |
| `--desk-700` | `#2c2f34` | Active tab, raised controls |
| `--desk-line` | `#33363c` | 1 px hairlines between panels |
| `--desk-well` | `#0f1012` | Fader wells, segmented-control wells (inset shadow) |
| `--desk-text` | `#d9dbe0` | Body text |
| `--desk-muted` | `#9a9da6` | Labels, inactive tabs |
| `--accent` (older name `--seed`) | the app theme's text colour, **never** the colour being designed for Spotify (owner, 2026-12-12) | the soft glow behind the window, the lit (open) menu, the Apply button, focus rings |
| `--ok` | `#3ddc84` | Status lights (Spotify ready, Spicetify ready) |

- **Type:** display **Big Shoulders Display** (600/800, uppercase, letter-spacing 0.04–0.06em) for the logo, panel titles and the Apply button;
  text **Figtree** (400/600/700). Both are free (SIL Open Font License) and are **bundled with the app** (no internet needed at runtime).
- **Shapes:** two radii only: 6 px (controls) and 14 px (window, preview). Depth language: inset wells + hairlines; one soft glow, only on the Apply button. The top bar is a house icon, the name and a gear icon (2026-12-12, I-014); the old LED dot is gone.
- **Controls:** faders (horizontal sliders with a metal-look cap) for every continuous value; segmented switches for choices (Dark/Light, compare mode).
- **Signature moment:** the Spotify preview repaints live as the owner picks. The program's own window does not follow the colour (P25): it keeps its app theme.
- **One page (I-015, 2026-12-12):** two near-black rounded cards (22 px) on a soft glow in the program's own theme colour, after the owner's reference picture. Left card: the **menus** (*Start a design*: One colour, Photo, Templates · *Fine-tune*: Part editor, Icons, Menus · *Yours*: My designs), each a row with a line icon (`src/ui/glyphs.tsx`), a short note of what is set in it, and a chevron; clicking drops it open in place (lit with a gradient like the reference's active item), clicking again folds it. Any number can be open, and folding never undoes a change. Middle card: *Live preview*, the Spotify look-alike showing every change at once, with **Compare** and the pill **Apply** (and its answer) at its top right. The Part editor swaps the preview for the compare view while it is open. Pills for buttons, round dark house and gear buttons in the top bar. The bottom bar shows the Spotify and Spicetify versions as small plain text (no dots; a line that is not ready turns orange). Scroll bars are slim, rounded and in the app theme's colours (lit in the design colour on hover). Styles: `src/ui/studio.css` (after `app.css`); component `src/ui/DockSection.tsx`.
- **Motion:** 150–200 ms ease-out on tab/selection changes; fader caps move without animation (direct manipulation); respects reduced-motion.

## 2. Generated themes on Spotify (prototype 2)

- **Default colour fill: "Deep"** (2a, option A): near-black surfaces with a hint of the hue, text near-white, accent = the seed colour.
  Rich and Light stay available as a per-design choice later, but new designs start Deep.
- **Album-art areas follow the theme** (2b, option B): lyrics background and lines, the Now Playing card, playlist/album header gradients, the small header text (description, song count; 2026-12-12), the colour layers behind artist pages (on a photo the header picture fades into the wallpaper; 2026-12-12) and the Home header
  are painted in theme colours, not the per-song album colours. The renderer must override them (selectors: `lyrics-lyrics-*`, `main-entityHeader-*`,
  `main-nowPlayingView-*` from Spicetify's css-map; see [spike-findings](spike-findings.md) finding 3). Readability rules then apply to these areas too.
- 2c (Spotify font) was overtaken by the part editor: fonts are chosen per part (ADR-0014).

## 3. Photo wallpaper (prototype 3)

- **Filters offered** (3a): Original, Black & white, Duotone (theme colour), Film grain, Vivid, Faded + dark edges (vignette). All six were chosen.
  Grain is also a slider. Prototype values: B&W `grayscale(1) contrast(1.1)`; Duotone `grayscale(1) contrast(1.2)` + theme colour in `mix-blend-mode: color`;
  Grain = SVG fractal noise overlay at 35 %; Vivid `saturate(1.7) contrast(1.1)`; Faded `saturate(0.6) brightness(1.1) sepia(0.2)` + vignette.
- **Defaults** (3b/3c): blur **16 px**, darken **55 %**. Readability (rule C6) can force darker; the UI says so when it does.
- *Built in I-004 U-02:* the looks use exactly these filter values. Film grain became opaque grey noise at up to 20 % opacity (the prototype: half-transparent noise at 35 %), so text can always be made readable over it; the owner judges its strength in the Photo tab (colour-engine.md, Wallpaper).

## 4. The editor (prototype 4)

- **Compare view is switchable between all three layouts** (4a): C "close-up of the part + one big preview" (default), A "three side by side",
  B "before/after slider" (original via a toggle).
- Click a part in the preview (dashed outline on hover, solid outline when selected) or pick it from the part list; the inspector shows only the controls that part allows.
  "Keep change" commits to the current version; "Undo" drops the pending change.
- Copying a part from another template shows three samples before accepting: the part in the source template, in the current design, and the result (4b).

**Preview size (2026-12-12):** the Spotify look-alike fills the middle card up to 1360 px wide, so a full-screen window gets a big preview and a small window a snug one that never spills.
