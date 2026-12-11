import { describe, expect, it } from 'vitest';
import { oneColourDesign, START_CHOICE, withParts } from './design';

const base = oneColourDesign(START_CHOICE, '2026-12-11T00:00:00.000Z');

describe('withParts', () => {
  it('returns the design with the parts set and no notes when nothing needs fixing', () => {
    const themed = withParts(base, { 'song-titles': { size: 18 } }, []);
    expect(themed.parts).toEqual({ 'song-titles': { size: 18 } });
    expect(themed.adjustments).toEqual(base.adjustments);
  });

  it('makes an unreadable part colour readable and says so in the adjustments', () => {
    const themed = withParts(base, { 'song-titles': { colour: '#101010' } }, []);
    expect(themed.parts['song-titles']?.colour).not.toBe('#101010');
    expect(themed.adjustments.some((note) => note.startsWith('Song titles colour made lighter'))).toBe(true);
  });

  it('keeps the design id and carries the fonts', () => {
    const fonts = [{ id: 'win-georgia', family: 'Georgia', source: 'windows' as const, weights: [400] }];
    const themed = withParts(base, {}, fonts);
    expect(themed.id).toBe(base.id);
    expect(themed.fonts).toEqual(fonts);
  });
});
