import { describe, expect, it } from 'vitest';
import type { SettingsStorage } from './appSettings';
import {
  EMPTY_FAVOURITES,
  RECENT_MAX,
  loadFavourites,
  rememberColour,
  saveFavourites,
  toggleColour,
  toggleFont,
  usedColours,
} from './favourites';

function memory(initial?: string): SettingsStorage {
  let value = initial ?? null;
  return {
    getItem: () => value,
    setItem: (_k, v) => {
      value = v;
    },
  };
}

describe('favourites', () => {
  it('starts empty', () => {
    expect(loadFavourites(memory())).toEqual(EMPTY_FAVOURITES);
  });

  it('toggling a font stars it, toggling again removes it, and the other kinds are untouched', () => {
    const one = toggleFont(EMPTY_FAVOURITES, 'Fraunces');
    expect(one.fonts).toEqual(['Fraunces']);
    expect(toggleFont(one, 'Fraunces').fonts).toEqual([]);
    expect(toggleColour(one, '#AABBCC').fonts).toEqual(['Fraunces']);
  });

  it('colours are kept in lower case, so #ABCDEF and #abcdef are the same colour', () => {
    const one = toggleColour(EMPTY_FAVOURITES, '#ABCDEF');
    expect(one.colours).toEqual(['#abcdef']);
    expect(toggleColour(one, '#abcdef').colours).toEqual([]);
  });

  it('is remembered and read back', () => {
    const storage = memory();
    const fav = toggleColour(toggleFont(EMPTY_FAVOURITES, 'Lobster'), '#112233');
    saveFavourites(storage, fav);
    expect(loadFavourites(storage)).toEqual(fav);
  });

  it('damaged or odd saved text means no favourites, and bad entries are dropped', () => {
    expect(loadFavourites(memory('{oops'))).toEqual(EMPTY_FAVOURITES);
    expect(loadFavourites(memory('[1,2]'))).toEqual(EMPTY_FAVOURITES);
    const odd = JSON.stringify({ fonts: ['Ok', 5, ''], colours: ['#ABCDEF', 'red', 7], recent: ['#000000', 'nope'] });
    expect(loadFavourites(memory(odd))).toEqual({ fonts: ['Ok'], colours: ['#abcdef'], recent: ['#000000'] });
  });

  it('a storage that refuses never throws', () => {
    const broken: SettingsStorage = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('full');
      },
    };
    expect(loadFavourites(broken)).toEqual(EMPTY_FAVOURITES);
    expect(() => {
      saveFavourites(broken, EMPTY_FAVOURITES);
    }).not.toThrow();
  });

  it('remembers used colours newest first, without repeats, up to a limit', () => {
    let fav = EMPTY_FAVOURITES;
    for (let i = 0; i < RECENT_MAX + 3; i += 1) fav = rememberColour(fav, `#0000${i.toString(16).padStart(2, '0')}`);
    expect(fav.recent).toHaveLength(RECENT_MAX);
    expect(fav.recent[0]).toBe(`#0000${(RECENT_MAX + 2).toString(16).padStart(2, '0')}`);
    const again = rememberColour(fav, fav.recent[3] ?? '#000000');
    expect(again.recent[0]).toBe(fav.recent[3]);
    expect(new Set(again.recent).size).toBe(again.recent.length);
  });

  it('the colours on offer are the current one, the used ones and the starred ones, once each; "only" keeps the starred', () => {
    let fav = rememberColour(EMPTY_FAVOURITES, '#111111');
    fav = toggleColour(fav, '#222222');
    expect(usedColours(fav, '#333333', false)).toEqual(['#333333', '#111111', '#222222']);
    expect(usedColours(fav, '#111111', false)).toEqual(['#111111', '#222222']);
    expect(usedColours(fav, '#333333', true)).toEqual(['#222222']);
  });
});
