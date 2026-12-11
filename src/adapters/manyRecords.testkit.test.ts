// The busy PC must itself be valid, or the tests built on it would measure error handling instead of a long list.
import { describe, expect, it } from 'vitest';
import { parseTheme } from '../engine/theme';
import { MANY, manyDesigns, manyFavourites, manyRecordsAdapters, manyWindowsFonts } from './manyRecords.testkit';

describe('the busy PC', () => {
  it('has hundreds of valid, distinct designs, including the longest names allowed, and one damaged file', () => {
    const files = manyDesigns();
    expect(files).toHaveLength(MANY.designs + 1);
    const good = files.slice(0, -1).map((f) => parseTheme(JSON.parse(f.json)));
    expect(good.every((r) => r.ok)).toBe(true);
    const names = good.map((r) => (r.ok ? r.value.name : ''));
    expect(new Set(names).size).toBe(names.length);
    expect(Math.max(...names.map((n) => n.length))).toBe(40);
    expect(new Set(files.map((f) => f.id)).size).toBe(files.length);
  });

  it('has many fonts, some with very long names, and long favourite lists', () => {
    const fonts = manyWindowsFonts();
    expect(fonts).toHaveLength(MANY.windowsFonts);
    expect(Math.max(...fonts.map((f) => f.length))).toBeGreaterThan(50);
    const fav = manyFavourites();
    expect(fav.fonts).toHaveLength(MANY.favouriteFonts);
    expect(new Set(fav.colours).size).toBe(MANY.favouriteColours);
    expect(fav.colours.every((c) => /^#[0-9a-f]{6}$/.test(c))).toBe(true);
  });

  it('serves them through the adapters', async () => {
    const adapters = manyRecordsAdapters();
    const designs = await adapters.listDesigns();
    expect(designs.ok && designs.value.length).toBe(MANY.designs + 1);
    const fonts = await adapters.listWindowsFonts();
    expect(fonts.ok && fonts.value.length).toBe(MANY.windowsFonts);
  });
});
