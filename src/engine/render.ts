// Theme → the two files Spicetify reads: color.ini (the colour roles) and user.css (everything colour.ini can't do).
// Proven on the owner's Spotify 1.3.13.2972 + Spicetify 2.46.7 in the I-001 spike (docs/explanation/spike-findings.md).
// Later Phase A units add wallpaper (A11), part styles (A11b), fonts (A11c) and icons (A11d) to user.css.

import { labelOn } from './contrast';
import { ROLES } from './roles';
import type { Theme } from './theme';

/** The generated files, ready to write into Spicetify's `Themes/ThemeStudio/` folder. */
export interface SpicetifyFiles {
  colorIni: string;
  userCss: string;
}

/**
 * Renders a validated theme into Spicetify's files. Pure and deterministic: the same theme always gives the same bytes.
 *
 * @example
 * const { colorIni, userCss } = renderSpicetifyTheme(theme);
 * // colorIni → "[midnight-7f3a]\ntext               = f4f6ff\n…"
 */
export function renderSpicetifyTheme(theme: Theme): SpicetifyFiles {
  return { colorIni: renderColorIni(theme), userCss: renderUserCss(theme) };
}

/** Longest role name, so the `=` signs line up like Spicetify's own color.ini. */
const KEY_WIDTH = Math.max(...ROLES.map((r) => r.length));

function renderColorIni(theme: Theme): string {
  const lines = [
    `; Theme Studio: ${oneLine(theme.name)}. Written on every Apply; edits here are overwritten.`,
    `; Hex without "#" is Spicetify's format.`,
    `[${theme.id}]`,
    ...ROLES.map((role) => `${role.padEnd(KEY_WIDTH)} = ${theme.colours[role].slice(1)}`),
  ];
  return `${lines.join('\n')}\n`;
}

function renderUserCss(theme: Theme): string {
  const label = labelOn(theme.colours.button);
  return `/* Theme Studio: ${commentSafe(theme.name)} (${theme.id}). Written on every Apply; edits here are overwritten. */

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

/* 4. Window background and the player bar. */
body,
.Root__top-container {
  background-color: var(--spice-sidebar);
}
.Root__now-playing-bar,
.main-nowPlayingBar-nowPlayingBar {
  background-color: var(--spice-player);
}

/* 5. Album-art areas follow the theme (owner's choice, visual-design.md §2): lyrics, headers and the Now Playing
      panel are painted in theme colours instead of colours taken from the cover. Spotify sets these inline, so
      !important is needed. Text there is text-on-main and subtext-on-main, already covered by rules C1 and C2. */
.lyrics-lyrics-container,
.lyrics-lyrics-background,
.lyrics-lyrics-contentWrapper {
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
