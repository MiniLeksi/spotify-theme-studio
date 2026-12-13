// The icons the owner can replace (ADR-0014, I-007 U-01): ids and plain names (the theme format's `icons` keys), where each
// one is in Spotify, and the CSS that draws the owner's icon in its place. Ids only ever get ADDED, never renamed or removed
// (ADR-0015).

import type { Theme } from './theme';

export const ICONS = {
  logo: 'Spotify logo',
  play: 'Play',
  pause: 'Pause',
  next: 'Next',
  previous: 'Previous',
  shuffle: 'Shuffle',
  repeat: 'Repeat',
  heart: 'Save (heart / plus)',
  saved: 'Saved (filled heart / tick)',
  home: 'Home',
  search: 'Search',
  library: 'Your Library',
  queue: 'Queue',
  lyrics: 'Lyrics',
  volume: 'Volume',
  'now-playing-view': 'Now Playing view',
} as const;

/** One icon id, e.g. `'play'`. */
export type IconId = keyof typeof ICONS;

/** Every icon id, in catalogue order. */
export const ICON_IDS = Object.keys(ICONS) as IconId[];

/** True when `id` is an icon Morphfy JS Atelier knows. */
export function isIconId(id: string): id is IconId {
  return Object.hasOwn(ICONS, id);
}

/**
 * The save button: ticked or not, next to the song in the player bar and in song rows. Spotify 1.3.13 gives it no
 * `main-addButton-button` class and no test id (seen 2026-12-13), so it is found by where it sits.
 */
const save = (ticked: boolean): IconSpec => ({
  selectors: ['.main-nowPlayingWidget-plusButtonWrapper button', '.main-trackList-rowAddToPlaylistButton'].map(
    (b) => `${b}[aria-checked="${String(ticked)}"] svg`,
  ),
});

/** Where an icon is: selectors of the `<svg>` elements Spotify draws it with. Empty: not drawable on this Spotify yet. */
export interface IconSpec {
  selectors: readonly string[];
}

/** The play and pause buttons (small round one in the player bar, big green one on pages) switch one button's drawing. */
const PLAY_BUTTONS = ['[data-testid="control-button-playpause"]', '[data-testid="play-button"]'];
const button = (testId: string): IconSpec => ({ selectors: [`[data-testid="${testId}"] svg`] });
/** Play and pause share a button and a translated label, so they are told apart by the start of the shape Spotify draws. */
const shape = (small: string, large: string): IconSpec => ({
  selectors: PLAY_BUTTONS.map((b) => `${b} svg:has(path[d^="${small}"], path[d^="${large}"])`),
});

/**
 * The catalogue. Every class, test id and shape is checked against what was recorded from the owner's Spotify
 * (tests/integration/render-selectors.test.ts); that each one is exactly the icon named is `[inferred]` until the M1 check.
 *
 * @example
 * ICON_CATALOGUE.next.selectors; // ['[data-testid="control-button-skip-forward"] svg']
 */
export const ICON_CATALOGUE: Record<IconId, IconSpec> = {
  // The logo is the start-page link at the left of the top bar; it has no stable class of its own. Only the web player
  // draws it: the desktop app has no logo in its window (seen 2026-12-13), so there it matters for the shortcut alone.
  logo: { selectors: ['.Root__globalNav a[href="/"] svg'] },
  play: shape('M3 1.713', 'm7.05 3.606'),
  pause: shape('M2.7 1a.7.7', 'M5.7 3a.7.7'),
  next: button('control-button-skip-forward'),
  previous: button('control-button-skip-back'),
  shuffle: button('control-button-shuffle'),
  repeat: button('control-button-repeat'),
  heart: save(false),
  saved: save(true),
  home: { selectors: ['.main-globalNav-navLink svg'] },
  search: { selectors: ['.main-globalNav-searchSection .main-globalNav-link-icon'] },
  // Spotify 1.3.13 puts words there, not a picture (inside a folder, a back arrow, which must stay one).
  library: { selectors: [] },
  queue: button('control-button-queue'),
  lyrics: button('lyrics-button'),
  volume: button('volume-bar-toggle-mute-button'),
  // Spotify 1.3.13 gives this button no stable class, test id or unique shape: nothing is drawn until one is found.
  'now-playing-view': { selectors: [] },
};

/** Only plain base64 pictures: anything else could close the url("…") and add its own CSS. */
const ICON_DATA_URI = /^data:image\/(svg\+xml|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/;

/**
 * The CSS that replaces the owner's chosen icons. Spotify's own drawing is hidden (its shapes, not the element, so the
 * button keeps its size and place) and the owner's picture fills the same box:
 * - `mask`: the picture is a stencil over `currentColor`, so the icon takes the colour Spotify gives that button (theme colours,
 *   hover, active green) like the original;
 * - `picture`: the picture is drawn as it is (full colour).
 * `files` maps icon id → data URI (the adapter reads the file or the pack). Icons with no known place are skipped.
 *
 * @example
 * renderIcons(theme, { play: 'data:image/svg+xml;base64,…' });
 */
export function renderIcons(theme: Theme, files: Readonly<Partial<Record<IconId, string>>> = {}): string {
  const rules: string[] = [];
  for (const id of ICON_IDS) {
    const ref = theme.icons[id];
    const { selectors } = ICON_CATALOGUE[id];
    if (!ref || selectors.length === 0) continue;
    const uri = files[id];
    if (uri === undefined) throw new RangeError(`The icon "${ICONS[id]}" is set but its picture was not provided.`);
    if (!ICON_DATA_URI.test(uri)) {
      throw new RangeError(`The icon "${ICONS[id]}" must be a base64 SVG, PNG or WebP data URI.`);
    }
    const draw =
      ref.mode === 'mask'
        ? [
            'background-color: currentColor',
            `-webkit-mask: url("${uri}") center / contain no-repeat`,
            `mask: url("${uri}") center / contain no-repeat`,
          ]
        : [`background: url("${uri}") center / contain no-repeat`];
    rules.push(
      `/* ${ICONS[id]} */\n${selectors.join(',\n')} {\n${draw.map((d) => `  ${d} !important;`).join('\n')}\n}\n` +
        `${selectors.map((s) => `${s} > *`).join(',\n')} {\n  visibility: hidden !important;\n}`,
    );
  }
  if (rules.length === 0) return '';
  return `\n/* 10. Icons (I-007 U-01): the owner's icons drawn over Spotify's (hidden) ones. */\n${rules.join('\n')}\n`;
}
