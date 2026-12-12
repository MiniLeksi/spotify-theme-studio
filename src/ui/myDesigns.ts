// My designs (I-009 U-02, I-003 U-03): saving what the owner made under their own name, and reading it back.
// Pure helpers; the screen (screens/MyDesigns.tsx) and App use them, the adapters do the actual file work.

import type { StoredDesign } from '../adapters';
import { parseTheme, type Theme } from '../engine/theme';
import type { OneColourChoice } from './design';

/** The longest design name (the file format allows 1–40 characters). */
export const NAME_MAX = 40;

/**
 * A short lowercase ASCII word list for an id: accents dropped, other symbols turned into "-".
 *
 * @example
 * slugify('Night Drive 2!'); // 'night-drive-2'
 */
export function slugify(name: string): string {
  const slug = name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 24)
    .replace(/-+$/g, '');
  return slug === '' ? 'design' : slug;
}

/**
 * A fresh design id: the name's words plus four random hex digits (the engine's id rule), so two designs with the
 * same name still get different files.
 *
 * @example
 * newDesignId('Night Drive', Math.random); // 'night-drive-3fa9'
 */
export function newDesignId(name: string, random: () => number): string {
  const digits = Math.floor(random() * 0x10000)
    .toString(16)
    .padStart(4, '0')
    .slice(-4);
  return `${slugify(name)}-${digits}`;
}

export type NameCheck = { ok: true; name: string } | { ok: false; reason: 'empty' | 'too-long' | 'taken' };

/**
 * Checks a name the owner typed. `taken` are the names already used; when renaming, pass the design's own name as `except`
 * so keeping its name is fine.
 *
 * @example
 * checkName('  Midnight mix ', []); // { ok: true, name: 'Midnight mix' }
 */
export function checkName(raw: string, taken: readonly string[], except?: string): NameCheck {
  const name = raw.trim();
  if (name === '') return { ok: false, reason: 'empty' };
  if (name.length > NAME_MAX) return { ok: false, reason: 'too-long' };
  const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();
  if (taken.some((t) => same(t, name) && !(except !== undefined && same(t, except))))
    return { ok: false, reason: 'taken' };
  return { ok: true, name };
}

/** The design as the owner's own saved design: new name and id, never marked built-in. */
export function savedDesign(design: Theme, name: string, id: string, now: string): Theme {
  return { ...design, builtIn: undefined, id, name, createdAt: now, updatedAt: now };
}

/**
 * `existing` with what is in the preview now: same file, name and creation date.
 *
 * @example
 * updatedDesign(design, saved, new Date().toISOString()).id === saved.id;
 */
export function updatedDesign(design: Theme, existing: Theme, now: string): Theme {
  return {
    ...savedDesign(design, existing.name, existing.id, now),
    createdAt: existing.createdAt,
    // A design that was opened and saved again must not collect the same engine notes twice.
    adjustments: [...new Set(design.adjustments)],
  };
}

/** The same design under a new name. */
export function renamed(theme: Theme, name: string, now: string): Theme {
  return { ...theme, name, updatedAt: now };
}

/** One entry of My designs: a good design, or a file that could not be read (with the plain reasons). */
export type SavedEntry = { id: string; theme: Theme } | { id: string; damaged: string[] };

/**
 * Reads every stored file. Good designs come first, sorted by name (ignoring case); damaged files follow, by id.
 *
 * @example
 * readSaved(await adapters.listDesigns()); // [{ id, theme }, { id, damaged: ['…'] }]
 */
export function readSaved(stored: readonly StoredDesign[]): SavedEntry[] {
  const entries = stored.map((file): SavedEntry => {
    let raw: unknown;
    try {
      raw = JSON.parse(file.json);
    } catch {
      return { id: file.id, damaged: ['The file is not readable.'] };
    }
    const parsed = parseTheme(raw);
    return parsed.ok ? { id: file.id, theme: parsed.value } : { id: file.id, damaged: parsed.error };
  });
  const good = entries.filter((e): e is { id: string; theme: Theme } => 'theme' in e);
  const bad = entries.filter((e) => 'damaged' in e);
  good.sort((a, b) => a.theme.name.toLowerCase().localeCompare(b.theme.name.toLowerCase()));
  bad.sort((a, b) => a.id.localeCompare(b.id));
  return [...good, ...bad];
}

/** The One-colour controls that recreate a colour-made design, or nothing for other kinds of design. */
export function choiceOf(theme: Theme): OneColourChoice | undefined {
  return theme.source.kind === 'colour' ? { seed: theme.source.seed, mode: theme.mode } : undefined;
}
