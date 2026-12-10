// The parts of Spotify the owner can restyle one by one (ADR-0014). This file holds the ids and plain names that the
// theme format refers to (theme.parts keys). Selectors and allowed properties are added in I-006 U-01.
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

/** True when `id` is a part Theme Studio knows. */
export function isPartId(id: string): id is PartId {
  return Object.hasOwn(PARTS, id);
}
