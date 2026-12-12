import { describe, expect, it } from 'vitest';
import { BUNDLED_FONTS } from './fonts';

describe('BUNDLED_FONTS (the starter fonts shipped with Morphfy JS Atelier)', () => {
  it('has about 20 fonts with unique ids and families', () => {
    expect(BUNDLED_FONTS.length).toBeGreaterThanOrEqual(18);
    expect(new Set(BUNDLED_FONTS.map((f) => f.id)).size).toBe(BUNDLED_FONTS.length);
    expect(new Set(BUNDLED_FONTS.map((f) => f.family)).size).toBe(BUNDLED_FONTS.length);
  });

  it('only ships fonts whose licence allows bundling (SIL Open Font License 1.1 or Apache 2.0)', () => {
    for (const f of BUNDLED_FONTS) expect(['OFL-1.1', 'Apache-2.0'], f.family).toContain(f.licence);
  });

  it('gives every font a valid id, weights, a style group and a file under assets/fonts/', () => {
    for (const f of BUNDLED_FONTS) {
      expect(f.id, f.family).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
      expect(f.file, f.family).toBe(`assets/fonts/${f.id}.woff2`);
      expect(f.weights.length, f.family).toBeGreaterThan(0);
      for (const w of f.weights) expect(w % 100 === 0 && w >= 100 && w <= 900, `${f.family} ${String(w)}`).toBe(true);
      expect(['sans', 'serif', 'mono', 'display'], f.family).toContain(f.group);
    }
  });
});
