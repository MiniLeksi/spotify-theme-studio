import { describe, expect, it } from 'vitest';
import { hexToOklch, toHex } from './colour';
import { checkReadability, contrastRatio, labelOn } from './contrast';
import { seededRandom } from './random';
import { ROLES } from './roles';
import { ROLE_TABLE, schemeFromSeed } from './scheme';

const hueDistance = (a: number, b: number) => Math.min(Math.abs(a - b), 360 - Math.abs(a - b));

describe('schemeFromSeed: the test vectors in readability-rules.md', () => {
  it('vector 1: Spotify green (#1db954), dark, needs no adjustments', () => {
    const { adjustments, unresolved } = schemeFromSeed('#1db954', 'dark');
    expect(adjustments).toEqual([]);
    expect(unresolved).toEqual([]);
  });

  it('vector 2: pure yellow (#ffff00), dark: the accent keeps hue ≈ 110° and passes C3 and C4', () => {
    const { colours } = schemeFromSeed('#ffff00', 'dark');
    expect(hueDistance(hexToOklch(colours.button).h, 110)).toBeLessThan(3);
    expect(contrastRatio(colours.button, colours.main)).toBeGreaterThanOrEqual(3);
    expect(contrastRatio(colours.button, colours.player)).toBeGreaterThanOrEqual(3);
    expect(contrastRatio(labelOn(colours.button), colours.button)).toBeGreaterThanOrEqual(4.5);
  });

  it('vector 3: mid grey (#808080), light: C1–C5 pass', () => {
    const { colours, unresolved } = schemeFromSeed('#808080', 'light');
    expect(unresolved).toEqual([]);
    expect(checkReadability(colours)).toEqual([]);
  });
});

describe('schemeFromSeed: what the owner sees', () => {
  it('fills every role with lowercase #rrggbb', () => {
    const { colours } = schemeFromSeed('#7b2cbf', 'dark');
    expect(Object.keys(colours).sort()).toEqual([...ROLES].sort());
    for (const hex of Object.values(colours)) expect(hex).toMatch(/^#[0-9a-f]{6}$/);
  });

  it('uses the seed itself as the accent when it already stands out (Spotify green stays Spotify green)', () => {
    expect(schemeFromSeed('#1db954', 'dark').colours.button).toBe('#1db954');
  });

  it('tints the surfaces with the seed hue ("Deep": near-black with a hint of the colour)', () => {
    const seed = hexToOklch('#1db954');
    const { colours } = schemeFromSeed('#1db954', 'dark');
    const main = hexToOklch(colours.main);
    expect(hueDistance(main.h, seed.h)).toBeLessThan(8);
    expect(main.l).toBeLessThan(0.25);
    expect(main.c).toBeGreaterThan(0.005);
    expect(main.c).toBeLessThan(0.05);
  });

  it('"Rich" surfaces are clearly more colourful than "Deep" ones', () => {
    const deep = hexToOklch(schemeFromSeed('#2f6fdb', 'dark', 'deep').colours.main);
    const rich = hexToOklch(schemeFromSeed('#2f6fdb', 'dark', 'rich').colours.main);
    expect(rich.c).toBeGreaterThan(deep.c * 2);
  });

  it('light mode has light surfaces and dark text', () => {
    const { colours } = schemeFromSeed('#2f6fdb', 'light');
    expect(hexToOklch(colours.main).l).toBeGreaterThan(0.9);
    expect(hexToOklch(colours.text).l).toBeLessThan(0.3);
  });

  it('gives a grey seed a fully grey scheme apart from the fixed red for errors', () => {
    const { colours } = schemeFromSeed('#808080', 'dark');
    for (const role of ROLES) {
      if (role === 'notification-error') continue;
      expect(hexToOklch(colours[role]).c, role).toBeLessThan(0.01);
    }
    expect(hueDistance(hexToOklch(colours['notification-error']).h, 25)).toBeLessThan(6);
  });

  it('is deterministic (same input, byte-identical output)', () => {
    expect(schemeFromSeed('#e85d04', 'light', 'light')).toEqual(schemeFromSeed('#e85d04', 'light', 'light'));
  });

  it('rejects a light fill for a dark theme and dark fills for a light theme, with a readable message', () => {
    expect(() => schemeFromSeed('#1db954', 'dark', 'light')).toThrow(/"light" fill is for light themes/);
    expect(() => schemeFromSeed('#1db954', 'light', 'rich')).toThrow(/"rich" fill is for dark themes/);
  });

  it('rejects a bad seed with the colour parser message', () => {
    expect(() => schemeFromSeed('green', 'dark')).toThrow(/is not a colour/);
  });
});

describe('schemeFromSeed: readability property (palette-rules invariant 1)', () => {
  it.each([
    ['dark', 'deep'],
    ['dark', 'rich'],
    ['light', 'light'],
  ] as const)('200 seeded random seeds, %s / %s: every scheme passes C1–C5', (mode, fill) => {
    const next = seededRandom(mode === 'dark' ? (fill === 'deep' ? 11 : 12) : 13);
    for (let i = 0; i < 200; i++) {
      const seed = toHex({ r: next(), g: next(), b: next() });
      const { colours, unresolved } = schemeFromSeed(seed, mode, fill);
      expect(unresolved, seed).toEqual([]);
      expect(checkReadability(colours), seed).toEqual([]);
    }
  });

  it('the table is readable on its own: 1,000 random seeds per fill need no adjustments at all', () => {
    // So one-colour designs never show "adjusted for readability" notes; enforcement is only a safety net here.
    const next = seededRandom(99);
    for (const [mode, fill] of [
      ['dark', 'deep'],
      ['dark', 'rich'],
      ['light', 'light'],
    ] as const) {
      for (let i = 0; i < 1000; i++) {
        const seed = toHex({ r: next(), g: next(), b: next() });
        expect(schemeFromSeed(seed, mode, fill).adjustments, `${seed} ${fill}`).toEqual([]);
      }
    }
  });

  it('keeps backgrounds calm for vivid seeds (surface colourfulness is capped)', () => {
    for (const vivid of ['#ff00ff', '#00ff00', '#0000ff', '#ff0000']) {
      const main = hexToOklch(schemeFromSeed(vivid, 'dark', 'rich').colours.main);
      // Rich main = 0.55 × min(seed chroma, 0.2) ≤ 0.11; a little slack for hex rounding.
      expect(main.c, vivid).toBeLessThanOrEqual(0.115);
    }
  });

  it('the edge seeds from palette-rules all pass in both modes', () => {
    const edges = ['#000000', '#ffffff', '#808080', '#ff0000', '#00ff00', '#0000ff', '#ffff00', '#1db954'];
    for (const seed of edges) {
      for (const mode of ['dark', 'light'] as const) {
        const { colours, unresolved } = schemeFromSeed(seed, mode);
        expect(unresolved, `${seed} ${mode}`).toEqual([]);
        expect(checkReadability(colours), `${seed} ${mode}`).toEqual([]);
      }
    }
  });
});

describe('ROLE_TABLE', () => {
  it('has an entry for every role in every fill', () => {
    for (const fill of ['deep', 'rich', 'light'] as const) {
      expect(Object.keys(ROLE_TABLE[fill]).sort()).toEqual([...ROLES].sort());
    }
  });
});
