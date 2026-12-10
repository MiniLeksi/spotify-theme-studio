import { describe, expect, it } from 'vitest';
import { parseTheme } from '../engine/theme';
import { normaliseHex, oneColourDesign, START_CHOICE } from './design';

const now = '2026-12-11T01:00:00Z';

describe('normaliseHex', () => {
  it('accepts the ways people write a colour', () => {
    expect(normaliseHex('1DB954')).toBe('#1db954');
    expect(normaliseHex(' #1Db954 ')).toBe('#1db954');
    expect(normaliseHex('#ff00aa')).toBe('#ff00aa');
  });

  it('refuses anything that is not six hex digits', () => {
    for (const text of ['', '#fff', '1db95', '#1db9544', 'green', '#gg0000'])
      expect(normaliseHex(text), text).toBeNull();
  });
});

describe('oneColourDesign', () => {
  it('is a valid design file the engine accepts', () => {
    const result = parseTheme(JSON.parse(JSON.stringify(oneColourDesign(START_CHOICE, now))));
    expect(result.ok, JSON.stringify(result)).toBe(true);
  });

  it('gives the same choice the same id, and dark and light different ids', () => {
    const dark = oneColourDesign({ seed: '#1db954', mode: 'dark' }, now);
    expect(dark.id).toBe('one-colour-1db954-da00');
    expect(oneColourDesign({ seed: '#1db954', mode: 'dark' }, 'later').id).toBe(dark.id);
    expect(oneColourDesign({ seed: '#1db954', mode: 'light' }, now).id).toBe('one-colour-1db954-f100');
  });

  it('uses the colour as the accent and a deep fill in dark mode', () => {
    const design = oneColourDesign({ seed: '#ff7a1a', mode: 'dark' }, now);
    expect(design.colours.button).toBe('#ff7a1a');
    expect(design.source).toEqual({ kind: 'colour', seed: '#ff7a1a', fill: 'deep' });
    expect(design.mode).toBe('dark');
  });

  it('needs no readability notes: the generator builds readable colours from the start (engine property test)', () => {
    for (const seed of ['#ffff00', '#000000', '#ffffff', '#0000ff', '#1db954'])
      for (const mode of ['dark', 'light'] as const)
        expect(oneColourDesign({ seed, mode }, now).adjustments, seed + mode).toEqual([]);
  });
});
