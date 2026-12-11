// A PC with a lot on it (I-012 U-03): hundreds of saved designs (some with the longest allowed names, one damaged file), hundreds of
// Windows fonts (some with very long names) and long lists of starred fonts and colours. The tests use it to prove that lists
// stay usable (no sideways spill, still quick) long after the owner has saved a lot. Deterministic: no clock, no randomness.

import { serialiseTheme, type Theme } from '../engine/theme';
import { TEMPLATES } from '../engine/templates';
import { createFakeAdapters, HEALTHY_ENVIRONMENT, type FakeAdapters } from './fake';
import { ok } from '../engine/result';
import type { StoredDesign } from './types';

/** How much is on the busy PC. */
export const MANY = { designs: 250, windowsFonts: 400, favouriteFonts: 150, favouriteColours: 150 } as const;

const ADJECTIVES = [
  'Midnight',
  'Neon',
  'Quiet',
  'Electric',
  'Velvet',
  'Sunburnt',
  'Arctic',
  'Smoky',
  'Golden',
  'Faded',
];
const NOUNS = [
  'Drive',
  'Garden',
  'Harbour',
  'Arcade',
  'Lounge',
  'Cathedral',
  'Skyline',
  'Workshop',
  'Orchard',
  'Station',
];

/** The nth design name: ordinary ones, plus every 7th at the longest allowed length (40) and every 11th made of wide letters. */
function designName(n: number): string {
  if (n % 11 === 0) return 'W'.repeat(40 - String(n).length) + String(n);
  const words = `${ADJECTIVES[n % ADJECTIVES.length] ?? ''} ${NOUNS[(n * 3) % NOUNS.length] ?? ''}`;
  return n % 7 === 0 ? `${String(n)} ${words} with a very long extra title`.slice(0, 40) : `${words} ${String(n)}`;
}

/**
 * `count` saved designs, each a real template restyled with its own name and id, plus one damaged file at the end.
 *
 * @example
 * manyDesigns(3).length; // 4 (three designs and one damaged file)
 */
export function manyDesigns(count: number = MANY.designs): StoredDesign[] {
  const designs = Array.from({ length: count }, (_, i): StoredDesign => {
    const template = TEMPLATES[i % TEMPLATES.length] as Theme;
    const rest: Theme = { ...template };
    delete rest.builtIn; // shipped templates are never written to disk
    const hex = (i + 4096).toString(16).slice(-4);
    const theme: Theme = {
      ...rest,
      id: `design-${String(i)}-${hex}`,
      name: designName(i),
      createdAt: '2026-12-11T10:00:00Z',
      updatedAt: '2026-12-11T10:00:00Z',
    };
    return { id: theme.id, json: serialiseTheme(theme) };
  });
  return [...designs, { id: 'broken-file-dead', json: '{ this is not a design' }];
}

/** Windows font names: ordinary, and every 9th very long. */
export function manyWindowsFonts(count: number = MANY.windowsFonts): string[] {
  return Array.from({ length: count }, (_, i) =>
    i % 9 === 0
      ? `Extremely Long Font Family Name Number ${String(i)} Condensed Semibold Italic`
      : `Font ${String(i).padStart(3, '0')}`,
  );
}

/** The favourites as the app stores them in the window's storage (key `theme-studio.favourites`): many fonts and many colours. */
export function manyFavourites(): { fonts: string[]; colours: string[]; recent: string[] } {
  const colours = Array.from({ length: MANY.favouriteColours }, (_, i) => {
    const h = (i * 2654435761) >>> 0; // spreads the hues without randomness
    return `#${(h & 0xffffff).toString(16).padStart(6, '0')}`;
  });
  return {
    fonts: [...manyWindowsFonts(MANY.windowsFonts).slice(0, MANY.favouriteFonts)],
    colours,
    recent: colours.slice(0, 8),
  };
}

/** Fake adapters for the busy PC: every design is already saved and the font list is long. */
export function manyRecordsAdapters(): FakeAdapters {
  const fake = createFakeAdapters(HEALTHY_ENVIRONMENT);
  // Saved the ordinary way, so the busy PC also keeps what the owner saves, renames and deletes during the test.
  for (const file of manyDesigns()) void fake.saveDesign(file.id, file.json);
  fake.calls.length = 0; // the set-up is not something the app did
  const fonts = manyWindowsFonts();
  return { ...fake, listWindowsFonts: () => Promise.resolve(ok(fonts)) };
}
