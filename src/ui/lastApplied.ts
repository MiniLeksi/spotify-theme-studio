// The design applied last, remembered so Home can offer "Apply again" (I-009 U-01). Kept in the window's own storage,
// like the settings, as the design's own file text so it is validated the same way when it is read back.

import { parseTheme, serialiseTheme, type Theme } from '../engine/theme';
import type { SettingsStorage } from './appSettings';

const KEY = 'theme-studio.last-applied';

/** Remembers the design that was just applied. A storage that refuses is ignored. */
export function saveLastApplied(storage: SettingsStorage, theme: Theme): void {
  try {
    storage.setItem(KEY, serialiseTheme(theme));
  } catch {
    /* A convenience only: never let a full or blocked storage break Apply. */
  }
}

/**
 * The design applied last, or `undefined` when there is none or the saved text is damaged.
 *
 * @example
 * loadLastApplied(localStorage)?.name; // 'Night Drive'
 */
export function loadLastApplied(storage: SettingsStorage): Theme | undefined {
  try {
    const text = storage.getItem(KEY);
    if (text === null) return undefined;
    const parsed = parseTheme(JSON.parse(text));
    return parsed.ok ? parsed.value : undefined;
  } catch {
    return undefined;
  }
}
