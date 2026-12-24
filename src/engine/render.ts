// Theme → the two files Spicetify reads: color.ini (the colour roles) and user.css (everything colour.ini can't do).
// Proven on the owner's Spotify 1.3.13.2972 + Spicetify 2.46.7 in the I-001 spike (docs/explanation/spike-findings.md).
// Later Phase A units add wallpaper (A11), part styles (A11b), fonts (A11c) and icons (A11d) to user.css.

import { labelOn } from './contrast';
import { renderFontFaces } from './fonts';
import { renderIcons, type IconId } from './icons';
import { renderPartStyles } from './partStyles';
import { ROLES } from './roles';
import type { Theme, Wallpaper } from './theme';
import { gradientCss, readableDim, type Gradient } from './gradient';
import { GRAIN_MAX_ALPHA, PANEL_ALPHA, photoFilterCss, VIGNETTE_ALPHA } from './wallpaper';
import { renderHoverLabelCss, renderMenuCss, renderMenuHoverCss } from './menus';
import { renderButtonCss } from './buttons';

/**
 * Files the theme refers to, already read and encoded by the adapter (the engine never touches the disk).
 * wallpaper: the photo as a data:image/jpeg;base64,… URI (JPEG ≤ 1920 px, I-004 U-04).
 */
export interface RenderAssets {
  wallpaper?: string;
  /** Font id → the font file as a `data:font/woff2;base64,…` URI. Only fonts the design uses are needed. */
  fonts?: Readonly<Record<string, string>>;
  /** Icon id → the picture as a `data:image/svg+xml|png|webp;base64,…` URI. Only icons the design sets are needed. */
  icons?: Readonly<Partial<Record<IconId, string>>>;
}

/** Spotify loads user.css on every start; beyond this it gets slow (docs/reference/testing.md budgets). */
export const USER_CSS_LIMIT = 1_500_000;

/** The generated files, ready to write into Spicetify's `Themes/ThemeStudio/` folder. */
export interface SpicetifyFiles {
  colorIni: string;
  userCss: string;
}

/**
 * Renders a validated theme into Spicetify's files. Pure and deterministic: the same theme always gives the same bytes.
 *
 * @example
 * const { colorIni, userCss } = renderSpicetifyTheme(theme, { wallpaper: photoDataUri });
 * // colorIni → "[midnight-7f3a]\ntext               = f4f6ff\n…"
 */
export function renderSpicetifyTheme(theme: Theme, assets: RenderAssets = {}): SpicetifyFiles {
  const userCss =
    renderUserCss(theme) +
    renderBackdrop(theme, assets) +
    (theme.menus ? renderMenuCss(theme.colours, theme.menus) : '') +
    renderMenuHoverCss(theme.colours) +
    (theme.hoverLabels ? renderHoverLabelCss(theme.colours, theme.hoverLabels) : '') +
    (theme.buttons ? renderButtonCss(theme.colours, theme.buttons) : '') +
    renderPartStyles(theme) +
    renderFontFaces(theme, assets.fonts) +
    renderIcons(theme, assets.icons);
  if (userCss.length > USER_CSS_LIMIT) {
    const mb = (userCss.length / 1_000_000).toFixed(1);
    throw new RangeError(
      `This design is too big for Spotify (${mb} MB; the limit is 1.5 MB). Use fewer fonts or icons, or a smaller photo.`,
    );
  }
  return { colorIni: renderColorIni(theme), userCss };
}

/** Longest role name, so the `=` signs line up like Spicetify's own color.ini. */
const KEY_WIDTH = Math.max(...ROLES.map((r) => r.length));

function renderColorIni(theme: Theme): string {
  const lines = [
    `; Morphfy JS Atelier: ${oneLine(theme.name)}. Written on every Apply; edits here are overwritten.`,
    `; Hex without "#" is Spicetify's format.`,
    `[${theme.id}]`,
    ...ROLES.map((role) => `${role.padEnd(KEY_WIDTH)} = ${theme.colours[role].slice(1)}`),
  ];
  return `${lines.join('\n')}\n`;
}

function renderUserCss(theme: Theme): string {
  const label = labelOn(theme.colours.button);
  return `/* Morphfy JS Atelier: ${commentSafe(theme.name)} (${theme.id}). Written on every Apply; edits here are overwritten. */

/* 1. Token bridge, base set. Spotify colours its UI with "Encore" tokens that Spicetify does not rewire, so each token
      is mapped to a colour role here (spike finding 1). The base set covers the main view and the library panel. */
.encore-dark-theme,
.encore-dark-theme .encore-base-set {
  --background-base: var(--spice-main);
  --background-highlight: var(--spice-highlight);
  --background-press: var(--spice-highlight);
  --background-elevated-base: var(--spice-main-elevated);
  --background-elevated-highlight: var(--spice-highlight-elevated);
  --background-elevated-press: var(--spice-highlight-elevated);
  --background-tinted-base: rgba(var(--spice-rgb-text), 0.1);
  --background-tinted-highlight: rgba(var(--spice-rgb-text), 0.14);
  --background-tinted-press: rgba(var(--spice-rgb-text), 0.21);
  --text-base: var(--spice-text);
  --text-subdued: var(--spice-subtext);
  --text-bright-accent: var(--spice-button);
  --text-positive: var(--spice-button);
  --text-announcement: var(--spice-notification);
  --text-negative: var(--spice-notification-error);
  --essential-base: var(--spice-text);
  --essential-subdued: var(--spice-button-disabled);
  --essential-bright-accent: var(--spice-button);
  --essential-positive: var(--spice-button);
  --essential-announcement: var(--spice-notification);
  --essential-negative: var(--spice-notification-error);
  --decorative-base: var(--spice-text);
  --decorative-subdued: var(--spice-misc);
}

/* 2. Window frame (top bar, gaps between panels) and muted accent sets: the sidebar role. */
.encore-dark-theme .encore-app-frame-set,
.encore-dark-theme .encore-muted-accent-set {
  --background-base: var(--spice-sidebar);
  --background-highlight: var(--spice-highlight);
  --background-press: var(--spice-highlight);
  --background-elevated-base: var(--spice-main-elevated);
  --background-elevated-highlight: var(--spice-highlight-elevated);
  --background-elevated-press: var(--spice-highlight-elevated);
  --text-base: var(--spice-text);
  --text-subdued: var(--spice-subtext);
  --text-bright-accent: var(--spice-button);
  --essential-base: var(--spice-text);
  --essential-subdued: var(--spice-button-disabled);
  --essential-bright-accent: var(--spice-button);
}

/* 3. Accent set (big play button, primary actions). The label is black or white, whichever reads better (rule C4). */
.encore-dark-theme .encore-bright-accent-set {
  --background-base: var(--spice-button);
  --background-highlight: var(--spice-button-active);
  --background-press: var(--spice-button-active);
  --background-elevated-base: var(--spice-button-active);
  --background-elevated-highlight: var(--spice-button-active);
  --background-elevated-press: var(--spice-button-active);
  --background-tinted-base: var(--spice-button);
  --background-tinted-highlight: var(--spice-button-active);
  --background-tinted-press: var(--spice-button-active);
  --text-base: ${label};
  --essential-base: ${label};
}

/* A chosen filter pill (Playlists, All…) wears the accent too (owner, 2026-12-12: Spotify draws it white). The older
   form of pill paints the span inside, the newer one itself. */
[data-encore-id="chip"][aria-checked="true"]:not([class*="legacy-chip"]),
[data-encore-id="chip"] > [class*="chip__inner--selected"] {
  background-color: var(--spice-button) !important;
}
[data-encore-id="chip"][aria-checked="true"],
[data-encore-id="chip"][aria-checked="true"] * {
  --text-base: ${label} !important;
  --essential-base: ${label} !important;
  color: ${label} !important;
}

/* 4. Window background and the player bar. */
body,
.Root__top-container {
  background-color: var(--spice-sidebar);
}
.Root__now-playing-bar,
.main-nowPlayingBar-nowPlayingBar {
  background-color: var(--spice-player);
}
/* The player bar's play/pause button wears the accent too (owner, M1 check 2026-12-11: Spotify draws it white).
   Its colour set may sit on the button or on a child, so both get the accent; the icon uses the label (rule C4). */
.Root__now-playing-bar [data-testid="control-button-playpause"],
.Root__now-playing-bar [data-testid="control-button-playpause"] * {
  --background-base: var(--spice-button) !important;
  --background-highlight: var(--spice-button-active) !important;
  --background-press: var(--spice-button-active) !important;
  --text-base: ${label} !important;
  --essential-base: ${label} !important;
}

/* 5. Album-art areas follow the theme (owner's choice, visual-design.md §2): lyrics, headers and the Now Playing
      panel are painted in theme colours instead of colours taken from the cover. Spotify sets these inline, so
      !important is needed. Text there is text-on-main and subtext-on-main, already covered by rules C1 and C2.
      Spotify 1.3.13 sets the lyrics colours inline on an element with a scrambled class name (observed in the
      unpacked xpui at the M1 check), so it is matched by the inline value it carries, which survives updates. */
.lyrics-lyrics-container,
.lyrics-lyrics-background,
.lyrics-lyrics-contentWrapper,
[style*="--lyrics-color-background"] {
  --lyrics-color-active: var(--spice-text) !important;
  --lyrics-color-inactive: var(--spice-subtext) !important;
  --lyrics-color-passed: var(--spice-subtext) !important;
  --lyrics-color-messaging: var(--spice-subtext) !important;
  --lyrics-color-background: var(--spice-main) !important;
  background-color: var(--spice-main) !important;
}
.main-entityHeader-backgroundColor,
.main-actionBarBackground-background,
.playlist-playlist-actionBarBackground-background,
.main-home-homeHeader,
.main-topBar-background {
  background-color: var(--spice-main) !important;
  background-image: none !important;
}
.main-nowPlayingView-gradient,
.main-nowPlayingView-lyricsGradient {
  background: none !important;
}
/* Artist pages put two layers in the cover's colour behind the page: one over the whole view at the top, and one that
      fades in over the header picture as you scroll (owner, 2026-12-12: a block of colour). */
[data-testid="overscroll-background"] {
  background-color: var(--spice-main) !important;
}
[data-testid="background-image"] + div::after {
  background-color: var(--spice-main) !important;
  background-image: none !important;
}
/* The small text under a title (description, "53 songs") too: Spotify takes a colour from each cover and sets it
      inline, so every playlist looked different (owner, 2026-12-12). The description's wrapper has no class; it is the
      one beside the meta line. */
.main-entityHeader-metaData[style*="--text-subdued"],
[style*="--text-subdued"]:has(~ .main-entityHeader-metaData) {
  --text-base: var(--spice-text) !important;
  --text-subdued: var(--spice-subtext) !important;
  --text-bright-accent: var(--spice-button) !important;
}

/* 6. Version-fragile (Spotify 1.3.13.2972): hashed class names change with Spotify updates. Harmless when missing.
      This one re-defines the accent as hard-coded green in the player bar (spike finding 4). */
.j8oFhNN4kf7WmRXv9rNf {
  --text-bright-accent: var(--spice-button);
}
`;
}

/** A design name inside a /* comment *\/: line breaks and comment terminators can't escape it. */
function commentSafe(text: string): string {
  return oneLine(text).replaceAll('*/', '* /');
}

/** Control characters (line breaks included) become spaces, so a name can't add lines to an ini file. */
function oneLine(text: string): string {
  return text.replace(/\p{Cc}/gu, ' ');
}

/** Only plain base64 images: anything else could close the url("…") and add its own CSS. */
const IMAGE_DATA_URI = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/;

/** The Now Playing cards on a photo: below PANEL_ALPHA.highlight, so they sit between two layers rule C6 checks. */
const CARD_ALPHA = 0.45;
/** The Now Playing title bar once scrolled. */
const PANEL_HEADER_ALPHA = 0.85;

/**
 * Film grain: opaque grey fractal noise (alpha forced to 1, so its strength is exactly the rect's opacity, as rule C6
 * assumes), drawn as a small tile. `#` must be escaped inside a data URI.
 */
function grainLayer(strength: number): string {
  const svg =
    "<svg xmlns='http://www.w3.org/2000/svg' width='180' height='180'><filter id='g'>" +
    "<feTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/>" +
    "<feColorMatrix type='matrix' values='0.33 0.33 0.33 0 0 0.33 0.33 0.33 0 0 0.33 0.33 0.33 0 0 0 0 0 0 1'/></filter>" +
    `<rect width='100%' height='100%' filter='url(#g)' opacity='${String(strength)}'/></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg).replaceAll('%27', "'")}")`;
}

/**
 * The Now Playing panel (right side) on a photo (owner, 2026-12-12: "this stays the same always"). Spotify stacks
 * several boxes there that each paint the base colour, so their see-through layers added up to nearly solid, and it
 * fills the info cards solid. The panel is painted once, like the other panels; the cards are a tint of the highlight
 * colour no stronger than the one rule C6 checks, so their text stays readable.
 */
function renderNowPlayingPanel(): string {
  return `.Root__right-sidebar {
  background-color: rgba(var(--spice-rgb-main), ${String(PANEL_ALPHA.main)}) !important;
  border-radius: 8px;
}
.Root__right-sidebar,
.Root__right-sidebar .encore-base-set {
  --background-base: transparent;
}
.Root__right-sidebar [data-npv-root] {
  --section-background-base: rgba(var(--spice-rgb-highlight), ${String(CARD_ALPHA)}) !important;
  background-color: transparent !important;
}
/* Spotify draws a black ring round the panel to hide its corners; on a photo it shows as black. */
.Root__right-sidebar [data-npv-root]::after {
  box-shadow: none !important;
}
.Root__right-sidebar .main-nowPlayingView-section {
  background-color: var(--section-background-base) !important;
}
/* The title bar fills in while the panel scrolls: nearly solid, so it stays readable over the cover art. */
.Root__right-sidebar .main-nowPlayingView-headerContainerV2 {
  --background-base: rgba(var(--spice-rgb-main), ${String(PANEL_HEADER_ALPHA)});
}
`;
}

/** What shows behind Spotify's see-through panels: the photo wallpaper, else the background gradient, else nothing. */
function renderBackdrop(theme: Theme, assets: RenderAssets): string {
  if (theme.wallpaper?.enabled) return renderWallpaper(theme.wallpaper, assets);
  return theme.gradient ? renderGradient(theme, theme.gradient) : '';
}

function renderGradient(theme: Theme, g: Gradient): string {
  const dim = readableDim(theme.colours, g);
  return `
/* 7. Background gradient (ADR-0024). The gradient sits on <body>; the window frame covers it with the frame colour at
      ${String(Math.round(dim * 100))} % (never less than text needs, rule C6); panels are see-through on top. */
body {
  background-color: #000;
  background-image: ${gradientCss(g.colours, g.angle)};
  background-attachment: fixed;
}
.Root__top-container {
  background-color: rgba(var(--spice-rgb-sidebar), ${String(dim)}) !important;
}
${renderSeeThrough()}`;
}

function renderWallpaper(w: Wallpaper, assets: RenderAssets): string {
  if (assets.wallpaper === undefined) throw new RangeError('The wallpaper is on but its picture was not provided.');
  if (!IMAGE_DATA_URI.test(assets.wallpaper)) {
    throw new RangeError('The wallpaper picture must be a base64 JPEG, PNG or WebP data URI.');
  }
  const photo = `url("${assets.wallpaper}")`;
  const layers =
    w.filter === 'duotone'
      ? { images: `linear-gradient(var(--spice-button), var(--spice-button)), ${photo}`, blend: 'color, normal' }
      : w.filter === 'faded'
        ? {
            images: `radial-gradient(ellipse at center, transparent 55%, rgba(0, 0, 0, ${String(VIGNETTE_ALPHA)}) 100%), ${photo}`,
            blend: 'normal, normal',
          }
        : { images: photo, blend: 'normal' };
  const filter = photoFilterCss(w.filter, w.blur);
  const grain =
    w.grain > 0 ? `\n  background-image: ${grainLayer(Math.round(w.grain * GRAIN_MAX_ALPHA * 1000) / 1000)};` : '';

  return `
/* 7. Photo wallpaper (spike finding 5, I-004 U-02). Layers, bottom to top, exactly as rule C6 models them
      (src/engine/wallpaper.ts): the photo on <body>; the window frame blurs and filters it, then covers it with the
      frame colour at the "darken" strength (${String(Math.round(w.dim * 100))} %) and the film grain; panels are see-through on top. */
body {
  background-color: #000;
  background-image: ${layers.images};
  background-position: center;
  background-size: cover;
  background-repeat: no-repeat;
  background-attachment: fixed;
  background-blend-mode: ${layers.blend};
}
.Root__top-container {
  background-color: rgba(var(--spice-rgb-sidebar), ${String(w.dim)}) !important;${grain}
  -webkit-backdrop-filter: ${filter};
  backdrop-filter: ${filter};
}
${renderSeeThrough()}`;
}

/** The panels, headers and pages made see-through, so what is on <body> shows: the same for a photo and a gradient. */
function renderSeeThrough(): string {
  return `.Root__nav-bar {
  background-color: transparent !important;
}
.encore-dark-theme .encore-app-frame-set,
.encore-dark-theme .encore-muted-accent-set {
  --background-base: transparent;
}
.encore-dark-theme,
.encore-dark-theme .encore-base-set {
  --background-base: rgba(var(--spice-rgb-main), ${String(PANEL_ALPHA.main)});
  --background-highlight: rgba(var(--spice-rgb-highlight), ${String(PANEL_ALPHA.highlight)});
}
.Root__now-playing-bar,
.main-nowPlayingBar-nowPlayingBar {
  background-color: rgba(var(--spice-rgb-player), ${String(PANEL_ALPHA.player)}) !important;
}
/* The big header on playlist, album and artist pages (and the Home header) is painted solid in section 5, and Spotify
   itself gives playlist headers a solid #121212 on top. On the photo that showed as a dark square hiding the wallpaper
   (owner, 2026-12-11), so here they are fully see-through like the rest. The sticky top bar keeps a light backing so
   its text stays readable over scrolling rows. */
.main-entityHeader-backgroundColor,
.main-entityHeader-backgroundColor[data-seamless-gradient],
.main-actionBarBackground-background,
.playlist-playlist-actionBarBackground-background,
.main-home-homeHeader {
  background-color: transparent !important;
  background-image: none !important;
}
.main-topBar-background {
  background-color: rgba(var(--spice-rgb-main), ${String(PANEL_ALPHA.main)}) !important;
}
/* The artist pages' colour layers would show through the see-through page, so they paint nothing here. Instead the header
   picture itself fades into the wallpaper as you scroll, at Spotify's own pace (--scroll, full at 0.2). */
[data-testid="overscroll-background"],
[data-testid="background-image"] + div::after {
  background: transparent !important;
}
div:has(> [data-testid="background-image"]) {
  opacity: calc(1 - var(--scroll, 0) * 5);
}
${renderNowPlayingPanel()}`;
}
