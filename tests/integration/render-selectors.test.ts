// Integration: every class name the renderer targets exists in the owner's Spotify (recorded class list from
// Spicetify's css-map, tests/fixtures/spotify-1.3.13.2972/classes.txt), or is one of Spotify's own unhashed
// names (Encore sets, Root__ layout). A typo or a renamed class would otherwise silently style nothing (risk R8).
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { BUTTON_GROUPS, GLASS_BUTTONS } from '../../src/engine/buttons';
import { ICON_CATALOGUE, ICON_IDS } from '../../src/engine/icons';
import { MENU_ITEM_HOVER } from '../../src/engine/menus';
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

/** Class names used in selectors, per numbered section: only the section marked version-fragile may use hashed names. */
function selectorClasses(css: string): { stable: string[]; fragile: string[] } {
  const found = { stable: [] as string[], fragile: [] as string[] };
  let kind: 'stable' | 'fragile' = 'stable';
  for (const piece of css.split(/(\/\*[\s\S]*?\*\/)/)) {
    if (piece.startsWith('/*')) {
      if (piece.includes('Version-fragile')) kind = 'fragile';
      else if (/^\/\* \d+[a-z]?\. /.test(piece)) kind = 'stable';
      continue;
    }
    for (const m of piece.replace(/\{[^}]*\}/g, '').matchAll(/\.([A-Za-z_][\w-]*)/g)) found[kind].push(m[1] ?? '');
  }
  return found;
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

describe('part catalogue selectors (I-006 U-01, rebuilt at the M2 check)', () => {
  // The M2 check on the real Spotify showed that most selectors named classes that Spicetify's css-map still lists but Spotify
  // no longer puts on any element. So parts must use hooks recorded from Spotify's real interface code (live-classes.txt),
  // its data-testid values, or its data-encore-id component ids.
  const lines = (name: string) =>
    readFileSync(new URL(`../fixtures/spotify-1.3.13.2972/${name}`, import.meta.url), 'utf8')
      .split(/\r?\n/)
      .filter((line) => line.length > 0 && !line.startsWith('#'));
  const live = new Set(lines('live-classes.txt'));
  const testIds = new Set(lines('testids.txt'));
  const encoreIds = new Set(lines('encore-ids.txt'));
  const classesOf = (selector: string) =>
    [...selector.replace(/"[^"]*"/g, '""').matchAll(/\.([A-Za-z_][\w-]*)/g)].map((m) => m[1] ?? '');
  const attr = (selector: string, name: string) =>
    [...selector.matchAll(new RegExp(`\\[${name}="([^"]+)"\\]`, 'g'))].map((m) => m[1] ?? '');

  it.each(PART_IDS)('%s uses only hooks that really exist in Spotify 1.3.13.2972', (id) => {
    const selectors = PART_CATALOGUE[id].selectors;
    for (const selector of selectors) {
      expect(
        classesOf(selector).filter((name) => !live.has(name) && !SPOTIFY_OWN.test(name)),
        `class in ${selector}`,
      ).toEqual([]);
      expect(
        attr(selector, 'data-testid').filter((value) => !testIds.has(value)),
        `data-testid in ${selector}`,
      ).toEqual([]);
      expect(
        attr(selector, 'data-encore-id').filter((value) => !encoreIds.has(value)),
        `data-encore-id in ${selector}`,
      ).toEqual([]);
    }
    const hooks = selectors.flatMap((s) => [...classesOf(s), ...attr(s, 'data-testid'), ...attr(s, 'data-encore-id')]);
    expect(hooks.length).toBeGreaterThan(0);
  });

  it('uses no hashed (version-fragile) class names', () => {
    const all = PART_IDS.flatMap((id) => PART_CATALOGUE[id].selectors.flatMap(classesOf));
    expect(all.filter((name) => /^[A-Za-z0-9]{20}$/.test(name))).toEqual([]);
  });

  it('regression: the big play button is styled on its button, not on the square wrapper around it', () => {
    // M2 check: the owner's colour filled an invisible square (pink) behind the green circle, because the wrapper div
    // `.main-playButton-PlayButton` was styled instead of the `button` inside it.
    for (const selector of PART_CATALOGUE['play-button'].selectors) {
      expect(selector).toMatch(/\.main-playButton-PlayButton\s+button$/);
    }
  });

  it('regression: song titles use the class Spotify really sets (rowMainContentTitle), not the retired rowTitle', () => {
    expect(PART_CATALOGUE['song-titles'].selectors).toEqual(['.main-trackList-rowMainContentTitle']);
    expect(PART_CATALOGUE['artist-names'].selectors).toEqual(['.main-trackList-rowMainContentSubTitle']);
  });
});

describe('menu item selectors (I-013 U-05)', () => {
  it('uses only class names and component ids that Spotify really puts on elements', () => {
    const lines = (name: string) =>
      readFileSync(new URL(`../fixtures/spotify-1.3.13.2972/${name}`, import.meta.url), 'utf8').split(/\r?\n/);
    const all = MENU_ITEM_HOVER.join('\n');
    const classes = [...all.matchAll(/\.([A-Za-z_][\w-]*)/g)].map((m) => m[1] ?? '');
    const ids = [...all.matchAll(/\[data-encore-id="([^"]+)"\]/g)].map((m) => m[1] ?? '');
    expect(classes.filter((name) => !lines('live-classes.txt').includes(name))).toEqual([]);
    expect(ids.filter((id) => !lines('encore-ids.txt').includes(id))).toEqual([]);
    expect(new Set(ids)).toEqual(new Set(['menuRow']));
  });
});

describe('glass button selectors (I-016)', () => {
  const lines = (name: string) =>
    readFileSync(new URL(`../fixtures/spotify-1.3.13.2972/${name}`, import.meta.url), 'utf8')
      .split(/\r?\n/)
      .filter((line) => line.length > 0 && !line.startsWith('#'));
  const live = new Set(lines('live-classes.txt'));
  const testIds = new Set(lines('testids.txt'));

  it.each(BUTTON_GROUPS)('%s uses only class names and test ids that really exist in Spotify', (group) => {
    for (const selector of GLASS_BUTTONS[group]) {
      const classes = [...selector.replace(/"[^"]*"/g, '""').matchAll(/\.([A-Za-z_][\w-]*)/g)].map((m) => m[1] ?? '');
      expect(
        classes.filter((name) => !live.has(name) && !SPOTIFY_OWN.test(name)),
        selector,
      ).toEqual([]);
      const ids = [...selector.matchAll(/\[data-testid="([^"]+)"\]/g)].map((m) => m[1] ?? '');
      expect(
        ids.filter((id) => !testIds.has(id)),
        selector,
      ).toEqual([]);
    }
  });
});

describe('icon selectors (I-007 U-01)', () => {
  const fixture = (name: string) =>
    readFileSync(new URL(`../fixtures/spotify-1.3.13.2972/${name}`, import.meta.url), 'utf8')
      .split(/\r?\n/)
      .filter((line) => line.length > 0);
  const testIds = new Set(fixture('testids.txt'));
  const iconPaths = fixture('icon-paths.txt');
  // The classes Spotify's interface code really puts on elements: css-map still lists names it no longer gives to anything.
  const live = new Set(fixture('live-classes.txt'));
  // Quoted values are test ids and path data, not class names: remove them before looking for `.class`.
  const classesIn = (selector: string) =>
    [...selector.replace(/"[^"]*"/g, '""').matchAll(/\.([A-Za-z_][\w-]*)/g)].map((m) => m[1] ?? '');

  it.each(ICON_IDS)('%s uses only class names, test ids and icon shapes recorded from Spotify 1.3.13.2972', (id) => {
    for (const selector of ICON_CATALOGUE[id].selectors) {
      expect(
        classesIn(selector).filter((name) => !live.has(name) && !SPOTIFY_OWN.test(name)),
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

  it('regression: the save heart and the saved tick are looked for where Spotify really puts that button', () => {
    // 1.3.13 names its button neither `main-addButton-button` nor by a test id (seen 2026-12-13): it is the ticked or
    // unticked button next to the song in the player bar, and the add-to-playlist button of a song row.
    for (const [id, ticked] of [
      ['heart', 'false'],
      ['saved', 'true'],
    ] as const) {
      expect(ICON_CATALOGUE[id].selectors).toEqual([
        `.main-nowPlayingWidget-plusButtonWrapper button[aria-checked="${ticked}"] svg`,
        `.main-trackList-rowAddToPlaylistButton[aria-checked="${ticked}"] svg`,
      ]);
    }
  });

  it('regression: Your Library has no picture to replace, so it is not offered', () => {
    // Its header holds the words only (and, inside a folder, the back arrow, which must stay an arrow).
    expect(ICON_CATALOGUE.library.selectors).toEqual([]);
  });

  it('uses no hashed (version-fragile) class names', () => {
    const all = ICON_IDS.flatMap((id) => ICON_CATALOGUE[id].selectors.flatMap(classesIn));
    expect(all.filter((name) => /^[A-Za-z0-9]{20}$/.test(name))).toEqual([]);
  });
});
