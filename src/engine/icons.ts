// The icons the owner can replace (ADR-0014). Ids and plain names that the theme format refers to (theme.icons keys);
// selectors and drawing come in I-007 U-01. Ids only ever get ADDED, never renamed or removed (ADR-0015).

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

/** True when `id` is an icon Theme Studio knows. */
export function isIconId(id: string): id is IconId {
  return Object.hasOwn(ICONS, id);
}
