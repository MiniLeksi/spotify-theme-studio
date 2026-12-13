// How the Icons menu sorts the icons (I-007 U-09): small groups that open and close, so the menu stays short in a narrow
// column. Every icon is in exactly one group (a test holds this).

import type { IconId } from '../engine/icons';

/** One group of the Icons menu. */
export interface IconGroup {
  id: 'player' | 'extras' | 'around' | 'shortcut';
  /** The name on the group's header. */
  title: string;
  ids: readonly IconId[];
}

/**
 * The groups, in the order shown.
 *
 * @example
 * ICON_GROUPS.find((g) => g.ids.includes('next'))?.title; // 'Player buttons'
 */
export const ICON_GROUPS: readonly IconGroup[] = [
  { id: 'player', title: 'Player buttons', ids: ['play', 'pause', 'next', 'previous', 'shuffle', 'repeat'] },
  {
    id: 'extras',
    title: 'Save, queue and sound',
    ids: ['heart', 'saved', 'queue', 'lyrics', 'volume', 'now-playing-view'],
  },
  { id: 'around', title: 'Top and side', ids: ['home', 'search', 'library'] },
  { id: 'shortcut', title: 'Desktop shortcut', ids: ['logo'] },
];
