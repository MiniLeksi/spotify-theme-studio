// The parts of Spotify the owner can restyle one by one (ADR-0014): ids and plain names (the theme format's parts keys),
// and per part the stable selectors it styles, what can be changed, and what it sits on (for readability checks).
import type { Role } from './roles';

// Ids only ever get ADDED, never renamed or removed: saved themes must stay valid (ADR-0015).

/** Every restyleable part, with the name the owner sees. `everything` is the global default for all text. */
export const PARTS = {
  everything: 'Everything (default for all text)',
  'song-titles': 'Song titles',
  'artist-names': 'Artist names',
  durations: 'Song lengths',
  'big-headings': 'Big headings (playlist and album names)',
  headings: 'Section headings',
  'library-names': 'Names in Your Library',
  'card-titles': 'Card titles',
  'tile-titles': 'Shortcut tile titles',
  'play-button': 'Big play button',
  'round-buttons': 'Round buttons',
  'player-bar': 'Player bar',
  'now-playing-title': 'Song title in the player bar',
  'search-box': 'Search box',
  chips: 'Filter chips',
  cards: 'Cards',
  tiles: 'Shortcut tiles',
  panels: 'Panels',
  'context-menu': 'Right-click menu',
  lyrics: 'Lyrics',
  'settings-text': 'Settings text',
  'nav-bar': 'Top bar',
} as const;

/** One part id, e.g. `'song-titles'`. */
export type PartId = keyof typeof PARTS;

/** All part ids in catalogue order. */
export const PART_IDS = Object.keys(PARTS) as PartId[];

/** True when `id` is a part Morphfy JS Atelier knows. */
export function isPartId(id: string): id is PartId {
  return Object.hasOwn(PARTS, id);
}

/** What the part editor can change. */
export type PartProperty = 'font' | 'size' | 'weight' | 'colour' | 'radius' | 'spacing' | 'border' | 'shadow' | 'glow';

/**
 * How a part is drawn, which decides what "colour" means and how it is kept readable:
 * - `text`: the text colour; must reach `minimum` against `background`. Shadow and glow are text shadows.
 * - `icon`: the icon colour; must reach 3:1 (non-text, like rule C3). Shadow and glow are drop shadows.
 * - `button`: the button's fill; its label is black or white, whichever reads better (rule C4). Fill ≥ 3:1 on `background`.
 * - `surface`: the background colour; main text (7:1) and secondary text (4.5:1) must stay readable on it.
 */
export type PartKind = 'text' | 'icon' | 'button' | 'surface';

/** One entry of the catalogue. */
export interface PartSpec {
  kind: PartKind;
  /**
   * CSS selectors, using only stable names: Spicetify's css-map classes (checked against the recorded class list by
   * tests/integration/render-selectors.test.ts), Spotify's own `encore-*` and `Root__*`, and plain element names.
   */
  selectors: readonly string[];
  allows: readonly PartProperty[];
  /** The colour role the part sits on (what its colour is checked against). */
  background: Role;
  /** Contrast its colour needs: 7 for main text, 4.5 for secondary text, 3 for icons and buttons. */
  minimum: number;
}

const TEXT: readonly PartProperty[] = ['font', 'size', 'weight', 'colour', 'shadow', 'glow'];
const SURFACE: readonly PartProperty[] = ['colour', 'radius', 'spacing', 'border', 'shadow', 'glow'];
const BUTTON: readonly PartProperty[] = ['colour', 'radius', 'border', 'shadow', 'glow'];

const text = (selectors: string[], background: Role = 'main', minimum = 7): PartSpec => ({
  kind: 'text',
  selectors,
  allows: TEXT,
  background,
  minimum,
});
const surface = (selectors: string[], background: Role, allows: readonly PartProperty[] = SURFACE): PartSpec => ({
  kind: 'surface',
  selectors,
  allows,
  background,
  minimum: 7,
});

/**
 * The catalogue. Selectors marked `[inferred]` in docs/reference/parts.md were picked from the class list, not yet seen
 * styled on real Spotify; the M1 acceptance check confirms them.
 *
 * @example
 * PART_CATALOGUE['song-titles'].selectors; // ['.main-trackList-rowTitle']
 */
export const PART_CATALOGUE: Record<PartId, PartSpec> = {
  // Font and weight only: a size for all text at once would break Spotify's layout.
  everything: { ...text(['.Root__top-container']), allows: ['font', 'weight'] },
  'song-titles': text(['.main-trackList-rowMainContentTitle']),
  'artist-names': text(['.main-trackList-rowMainContentSubTitle'], 'main', 4.5),
  durations: text(['.main-trackList-duration'], 'main', 4.5),
  'big-headings': text(['[data-testid="entity-header"] h1']),
  headings: text(['.main-shelf-shelf h2']),
  'library-names': text(['[data-encore-id="listRowTitle"]']),
  'card-titles': text(['[data-encore-id="cardTitle"]'], 'card'),
  // Tiles sit on a light tint of the text colour; `highlight` is a slightly harsher stand-in, so the check is on the safe side.
  'tile-titles': text(['[data-testid="shortcut-background"] ~ *'], 'highlight'),
  'play-button': {
    kind: 'button',
    // The button inside the wrapper: styling the wrapper `div` itself fills an invisible square (M2 check).
    selectors: ['.main-playButton-PlayButton button'],
    allows: BUTTON,
    background: 'main',
    minimum: 3,
  },
  'round-buttons': {
    kind: 'icon',
    selectors: [
      '[data-testid="control-button-playpause"]',
      '[data-testid="control-button-skip-back"]',
      '[data-testid="control-button-skip-forward"]',
      '[data-testid="control-button-shuffle"]',
      '[data-testid="control-button-repeat"]',
    ],
    allows: ['colour', 'shadow', 'glow'],
    background: 'player',
    minimum: 3,
  },
  'player-bar': surface(['.Root__now-playing-bar'], 'player'),
  'now-playing-title': text(['[data-testid="context-item-info-title"]'], 'player'),
  'search-box': surface(['.main-globalNav-searchInputContainer'], 'main-elevated'),
  chips: surface(['[data-encore-id="chipFilter"]', '[data-encore-id="chip"]'], 'highlight'),
  cards: surface(['[data-encore-id="card"]', '.main-card-cardContainer'], 'card'),
  tiles: surface(['[data-testid="shortcut-background"]'], 'highlight'),
  // The panels' colours are the theme's roles; here only their shape changes.
  panels: surface(['.Root__main-view', '.Root__nav-bar', '.Root__right-sidebar'], 'main', [
    'radius',
    'border',
    'shadow',
    'glow',
  ]),
  'context-menu': surface(['[data-encore-id="menu"]'], 'main-elevated'),
  // Lyric colours follow the theme's text roles (active, upcoming, past), so lyrics change only their type.
  lyrics: { ...text(['.lyrics-lyricsContent-text']), allows: ['font', 'size', 'weight', 'shadow', 'glow'] },
  'settings-text': text(['[data-testid="settings-page"]']),
  'nav-bar': surface(['.Root__globalNav'], 'sidebar'),
};
