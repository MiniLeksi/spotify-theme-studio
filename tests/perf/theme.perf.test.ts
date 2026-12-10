// Budgets (docs/reference/testing.md §3): opening a saved design (validate) and writing Spicetify's files (render)
// each stay under 1 ms, so a library of designs opens instantly and Apply never waits on the engine.
import { describe, it } from 'vitest';
import { renderSpicetifyTheme } from '../../src/engine/render';
import { schemeFromSeed } from '../../src/engine/scheme';
import { parseTheme, serialiseTheme, type Theme } from '../../src/engine/theme';
import { expectWithinBudget } from './budget';

const theme: Theme = {
  schemaVersion: 1,
  id: 'perf-check-0000',
  name: 'Perf check',
  source: { kind: 'colour', seed: '#7b2cbf', fill: 'deep' },
  mode: 'dark',
  colours: schemeFromSeed('#7b2cbf', 'dark').colours,
  parts: { 'song-titles': { size: 15, weight: 700, colour: '#ffeecc' }, cards: { radius: 12 } },
  fonts: [],
  icons: { play: { asset: 'pack:rounded/play', mode: 'mask' } },
  adjustments: [],
  createdAt: '2026-12-10T12:00:00Z',
  updatedAt: '2026-12-10T12:00:00Z',
};
const savedText = serialiseTheme(theme);

// The play icon the theme sets, as the adapter would pass it (a small SVG).
const playIcon = 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciLz4=';

describe('theme file and renderer budget', () => {
  it('reads and validates a saved design in under 1 ms', () => {
    expectWithinBudget('parseTheme', () => parseTheme(JSON.parse(savedText)), 1);
  });

  it("renders Spicetify's files in under 1 ms", () => {
    expectWithinBudget('renderSpicetifyTheme', () => renderSpicetifyTheme(theme, { icons: { play: playIcon } }), 1);
  });
});
