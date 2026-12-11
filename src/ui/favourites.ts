// Favourites (I-009 U-03): fonts and colours the owner starred, and the colours used lately. Kept in the window's own
// storage like the settings, and read back defensively: a damaged value never breaks the app, it just means "none".

import type { SettingsStorage } from './appSettings';

const KEY = 'theme-studio.favourites';

/** How many used colours are remembered. */
export const RECENT_MAX = 8;

export interface Favourites {
  /** Starred font families (a family name is the same whether it came from built in, this PC or Google). */
  readonly fonts: readonly string[];
  /** Starred colours, `#rrggbb` in lower case. */
  readonly colours: readonly string[];
  /** Colours used lately, newest first. */
  readonly recent: readonly string[];
}

export const EMPTY_FAVOURITES: Favourites = { fonts: [], colours: [], recent: [] };

const HEX = /^#[0-9a-fA-F]{6}$/;

const hexes = (value: unknown): string[] =>
  Array.isArray(value)
    ? value.filter((v): v is string => typeof v === 'string' && HEX.test(v)).map((v) => v.toLowerCase())
    : [];

const names = (value: unknown): string[] =>
  Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string' && v !== '' && v.length <= 100) : [];

/**
 * Reads the saved favourites; nothing saved, damaged text or a refusing storage all give none.
 *
 * @example
 * loadFavourites(localStorage).fonts; // ['Fraunces']
 */
export function loadFavourites(storage: SettingsStorage): Favourites {
  try {
    const raw: unknown = JSON.parse(storage.getItem(KEY) ?? 'null');
    if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return EMPTY_FAVOURITES;
    const o = raw as Record<string, unknown>;
    return { fonts: names(o.fonts), colours: hexes(o.colours), recent: hexes(o.recent).slice(0, RECENT_MAX) };
  } catch {
    return EMPTY_FAVOURITES;
  }
}

/** Remembers the favourites. A storage that refuses is ignored (a convenience, never a reason to fail). */
export function saveFavourites(storage: SettingsStorage, favourites: Favourites): void {
  try {
    storage.setItem(KEY, JSON.stringify(favourites));
  } catch {
    /* ignore */
  }
}

const flip = (list: readonly string[], item: string): string[] =>
  list.includes(item) ? list.filter((x) => x !== item) : [...list, item];

/** Stars the font family, or un-stars it when it already is. */
export function toggleFont(favourites: Favourites, family: string): Favourites {
  return { ...favourites, fonts: flip(favourites.fonts, family) };
}

/** Stars the colour, or un-stars it when it already is. */
export function toggleColour(favourites: Favourites, hex: string): Favourites {
  return { ...favourites, colours: flip(favourites.colours, hex.toLowerCase()) };
}

/** Notes a colour as just used: newest first, no repeats, at most `RECENT_MAX`. */
export function rememberColour(favourites: Favourites, hex: string): Favourites {
  const h = hex.toLowerCase();
  return { ...favourites, recent: [h, ...favourites.recent.filter((x) => x !== h)].slice(0, RECENT_MAX) };
}

/**
 * The colours to offer: the current one, the ones used lately and the starred ones, each once.
 * With `onlyStarred` just the starred ones.
 */
export function usedColours(favourites: Favourites, current: string, onlyStarred: boolean): string[] {
  if (onlyStarred) return [...favourites.colours];
  return [...new Set([current.toLowerCase(), ...favourites.recent, ...favourites.colours])];
}
