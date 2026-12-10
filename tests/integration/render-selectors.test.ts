// Integration: every class name the renderer targets exists in the owner's Spotify (recorded class list from
// Spicetify's css-map, tests/fixtures/spotify-1.3.13.2972/classes.txt), or is one of Spotify's own unhashed
// names (Encore sets, Root__ layout). A typo or a renamed class would otherwise silently style nothing (risk R8).
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ICON_CATALOGUE, ICON_IDS } from '../../src/engine/icons';
import { PART_CATALOGUE, PART_IDS } from '../../src/engine/parts';
import { renderSpicetifyTheme } from '../../src/engine/render';
import { schemeFromSeed } from '../../src/engine/scheme';
import type { Theme } from '../../src/engine/theme';

const recorded = new Set(
  readFileSync(new URL('../fixtures/spotify-1.3.13.2972/classes.txt', import.meta.url), 'utf8')
    .split(/\r?\n/)
    .filter((line) => line.length > 0 && !line.startsWith('#')),
);

/** Spotify's own unhashed class names that Spicetify's map doesn't list (observed in the spike). */
const SPOTIFY_OWN = /^(encore-[a-z-]+|Root__[a-z-]+)$/;

const theme: Theme = {
  schemaVersion: 1,
  id: 'selector-check-0000',
  name: 'Selector check',
  source: { kind: 'colour', seed: '#1db954', fill: 'deep' },
  mode: 'dark',
  colours: schemeFromSeed('#1db954', 'dark').colours,
  parts: {},
  fonts: [],
  icons: {},
  adjustments: [],
  createdAt: '2026-12-10T12:00:00Z',
  updatedAt: '2026-12-10T12:00:00Z',
};

/** Class names used in selectors: comments removed, then every `.name` outside rule bodies. */
function selectorClasses(css: string): { stable: string[]; fragile: string[] } {
  const [stablePart = '', fragilePart = ''] = css
    .replace(/\/\*[\s\S]*?\*\//g, (c) => (c.includes('Version-fragile') ? '@@FRAGILE@@' : ''))
    .split('@@FRAGILE@@');
  const classes = (text: string) =>
    [...text.replace(/\{[^}]*\}/g, '').matchAll(/\.([A-Za-z_][\w-]*)/g)].map((m) => m[1] ?? '');
  return { stable: classes(stablePart), fragile: classes(fragilePart) };
}

describe('renderer selectors', () => {
  const { stable, fragile } = selectorClasses(renderSpicetifyTheme(theme).userCss);

  it('finds the selectors it is meant to check (guards against a broken extractor)', () => {
    expect(stable).toContain('lyrics-lyrics-container');
    expect(stable).toContain('encore-base-set');
    expect(fragile).toEqual(['j8oFhNN4kf7WmRXv9rNf']);
  });

  it("uses only class names that exist in the recorded Spotify 1.3.13.2972 class list or are Spotify's own", () => {
    const unknown = stable.filter((name) => !recorded.has(name) && !SPOTIFY_OWN.test(name));
    expect(unknown).toEqual([]);
  });
});

describe('part catalogue selectors (I-006 U-01)', () => {
  const classesOf = (selector: string) => [...selector.matchAll(/\.([A-Za-z_][\w-]*)/g)].map((m) => m[1] ?? '');

  it.each(PART_IDS)('%s uses only class names from the recorded Spotify 1.3.13.2972 list', (id) => {
    const names = PART_CATALOGUE[id].selectors.flatMap(classesOf);
    expect(names.length).toBeGreaterThan(0);
    expect(names.filter((name) => !recorded.has(name) && !SPOTIFY_OWN.test(name))).toEqual([]);
  });

  it('uses no hashed (version-fragile) class names', () => {
    const all = PART_IDS.flatMap((id) => PART_CATALOGUE[id].selectors.flatMap(classesOf));
    expect(all.filter((name) => /^[A-Za-z0-9]{20}$/.test(name))).toEqual([]);
  });
});

describe('icon selectors (I-007 U-01)', () => {
  const fixture = (name: string) =>
    readFileSync(new URL(`../fixtures/spotify-1.3.13.2972/${name}`, import.meta.url), 'utf8')
      .split(/\r?\n/)
      .filter((line) => line.length > 0);
  const testIds = new Set(fixture('testids.txt'));
  const iconPaths = fixture('icon-paths.txt');
  // Quoted values are test ids and path data, not class names: remove them before looking for `.class`.
  const classesIn = (selector: string) =>
    [...selector.replace(/"[^"]*"/g, '""').matchAll(/\.([A-Za-z_][\w-]*)/g)].map((m) => m[1] ?? '');

  it.each(ICON_IDS)('%s uses only class names, test ids and icon shapes recorded from Spotify 1.3.13.2972', (id) => {
    for (const selector of ICON_CATALOGUE[id].selectors) {
      expect(
        classesIn(selector).filter((name) => !recorded.has(name) && !SPOTIFY_OWN.test(name)),
        selector,
      ).toEqual([]);
      const ids = [...selector.matchAll(/\[data-testid="([^"]+)"\]/g)].map((m) => m[1] ?? '');
      expect(
        ids.filter((testId) => !testIds.has(testId)),
        selector,
      ).toEqual([]);
      const shapes = [...selector.matchAll(/path\[d\^="([^"]+)"\]/g)].map((m) => m[1] ?? '');
      expect(
        shapes.filter((start) => !iconPaths.some((d) => d.startsWith(start))),
        selector,
      ).toEqual([]);
    }
  });

  it('maps at least 12 icons, the logo among them', () => {
    const mapped = ICON_IDS.filter((id) => ICON_CATALOGUE[id].selectors.length > 0);
    expect(mapped.length).toBeGreaterThanOrEqual(12);
    expect(mapped).toContain('logo');
  });

  it('uses no hashed (version-fragile) class names', () => {
    const all = ICON_IDS.flatMap((id) => ICON_CATALOGUE[id].selectors.flatMap(classesIn));
    expect(all.filter((name) => /^[A-Za-z0-9]{20}$/.test(name))).toEqual([]);
  });
});
