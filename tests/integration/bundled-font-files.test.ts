// The 20 starter font files shipped inside the app (I-006 U-04): they exist, are WOFF2, carry their licence, are the ones
// the engine lists, and the Rust shell embeds exactly those.
import { existsSync, readFileSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { BUNDLED_FONTS } from '../../src/engine/fonts';

const dir = new URL('../../src-tauri/assets/fonts/', import.meta.url);
const rust = readFileSync(new URL('../../src-tauri/src/fonts.rs', import.meta.url), 'utf8');

describe('bundled font files', () => {
  it.each(BUNDLED_FONTS.map((f) => [f.id] as const))('%s is a WOFF2 file with its OFL licence text', (id) => {
    const file = new URL(`${id}.woff2`, dir);
    expect(existsSync(file), `${id}.woff2`).toBe(true);
    expect(readFileSync(file).subarray(0, 4).toString('latin1')).toBe('wOF2');
    expect(statSync(file).size).toBeGreaterThan(5_000);
    expect(readFileSync(new URL(`${id}.LICENSE.txt`, dir), 'utf8')).toMatch(/SIL OPEN FONT LICENSE Version 1\.1/i);
  });

  it('the Rust shell embeds exactly the fonts the engine lists, in the same order', () => {
    const block = /bundled!\(([\s\S]*?)\);/.exec(rust)?.[1] ?? '';
    const ids = [...block.matchAll(/"([a-z0-9-]+)"/g)].map((m) => m[1]);
    expect(ids).toEqual([...BUNDLED_FONTS.map((f) => f.id)].sort((a, b) => ids.indexOf(a) - ids.indexOf(b)));
    expect(new Set(ids)).toEqual(new Set(BUNDLED_FONTS.map((f) => f.id)));
  });

  it('keeps the whole set small (under 1 MB) so the program stays light', () => {
    const total = BUNDLED_FONTS.reduce((sum, f) => sum + statSync(new URL(`${f.id}.woff2`, dir)).size, 0);
    expect(total).toBeLessThan(1_000_000);
  });
});
