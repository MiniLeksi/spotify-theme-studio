import { describe, expect, it } from 'vitest';
import { contrastRatio } from './contrast';
import { PART_CATALOGUE, PART_IDS } from './parts';
import { enforcePartReadability } from './partStyles';
import { seededRandom } from './random';
import { schemeFromSeed } from './scheme';

const dark = schemeFromSeed('#1db954', 'dark').colours;
const light = schemeFromSeed('#1db954', 'light').colours;

describe('the part catalogue', () => {
  it('has at least 20 parts, each with selectors and something to change', () => {
    expect(PART_IDS.length).toBeGreaterThanOrEqual(20);
    for (const id of PART_IDS) {
      expect(PART_CATALOGUE[id].selectors.length, id).toBeGreaterThan(0);
      expect(PART_CATALOGUE[id].allows.length, id).toBeGreaterThan(0);
    }
  });

  it('uses only readable minimums the rules define (7, 4.5 or 3)', () => {
    for (const id of PART_IDS) expect([7, 4.5, 3], id).toContain(PART_CATALOGUE[id].minimum);
  });
});

describe('enforcePartReadability', () => {
  it('keeps a readable text colour as it is', () => {
    const fixed = enforcePartReadability({ 'song-titles': { colour: '#ffeecc', size: 15 } }, dark, 'dark');
    expect(fixed).toEqual({ parts: { 'song-titles': { colour: '#ffeecc', size: 15 } }, notes: [] });
  });

  it('lightens a too-dark song-title colour in a dark theme until it reaches 7:1, and says so', () => {
    const fixed = enforcePartReadability({ 'song-titles': { colour: '#203020' } }, dark, 'dark');
    const colour = fixed.parts['song-titles']?.colour ?? '';
    expect(contrastRatio(colour, dark.main)).toBeGreaterThanOrEqual(7);
    expect(fixed.notes).toEqual(['Song titles colour made lighter so it reads clearly on the background.']);
  });

  it('holds secondary parts to 4.5:1, not 7:1', () => {
    const fixed = enforcePartReadability({ 'artist-names': { colour: '#304030' } }, dark, 'dark');
    const ratio = contrastRatio(fixed.parts['artist-names']?.colour ?? '', dark.main);
    expect(ratio).toBeGreaterThanOrEqual(4.5);
    expect(ratio).toBeLessThan(5);
  });

  it('darkens a too-light text colour in a light theme', () => {
    const fixed = enforcePartReadability({ headings: { colour: '#c0d0c0' } }, light, 'light');
    expect(contrastRatio(fixed.parts.headings?.colour ?? '', light.main)).toBeGreaterThanOrEqual(7);
    expect(fixed.notes).toEqual(['Section headings colour made darker so it reads clearly on the background.']);
  });

  it('checks a part against what it sits on (the song title in the player bar against the player colour)', () => {
    const colours = { ...dark, player: '#4a4a4a' };
    const fixed = enforcePartReadability({ 'now-playing-title': { colour: '#c0c0c0' } }, colours, 'dark');
    expect(contrastRatio(fixed.parts['now-playing-title']?.colour ?? '', '#4a4a4a')).toBeGreaterThanOrEqual(7);
  });

  it('moves a surface colour (not the text) so main and secondary text stay readable on it', () => {
    const fixed = enforcePartReadability({ cards: { colour: '#6a8a6a', radius: 12 } }, dark, 'dark');
    const card = fixed.parts.cards?.colour ?? '';
    expect(contrastRatio(dark.text, card)).toBeGreaterThanOrEqual(7);
    expect(contrastRatio(dark.subtext, card)).toBeGreaterThanOrEqual(4.5);
    expect(fixed.parts.cards?.radius).toBe(12);
    expect(fixed.notes).toEqual(['Cards colour made darker so text reads clearly on it.']);
  });

  it('holds buttons and icons to 3:1 against what they sit on', () => {
    const fixed = enforcePartReadability(
      { 'play-button': { colour: '#0a140c' }, 'round-buttons': { colour: '#101810' } },
      dark,
      'dark',
    );
    expect(contrastRatio(fixed.parts['play-button']?.colour ?? '', dark.main)).toBeGreaterThanOrEqual(3);
    expect(contrastRatio(fixed.parts['round-buttons']?.colour ?? '', dark.player)).toBeGreaterThanOrEqual(3);
    expect(fixed.notes).toHaveLength(2);
  });

  it('leaves switched-off parts and parts without a colour alone', () => {
    const parts = { lyrics: { size: 28 }, cards: { off: true, colour: '#6a8a6a' } };
    expect(enforcePartReadability(parts, dark, 'dark')).toEqual({ parts, notes: [] });
  });

  it('does not change the parts it was given', () => {
    const parts = { 'song-titles': { colour: '#203020' } };
    enforcePartReadability(parts, dark, 'dark');
    expect(parts).toEqual({ 'song-titles': { colour: '#203020' } });
  });

  it('every part colour ends up readable (500 seeded random colours on random schemes)', () => {
    const next = seededRandom(66);
    const hex = () =>
      `#${[0, 0, 0]
        .map(() =>
          Math.floor(next() * 256)
            .toString(16)
            .padStart(2, '0'),
        )
        .join('')}`;
    const coloured = PART_IDS.filter((id) => PART_CATALOGUE[id].allows.includes('colour'));
    for (let i = 0; i < 500; i++) {
      const mode = i % 2 === 0 ? 'dark' : 'light';
      const colours = schemeFromSeed(hex(), mode).colours;
      const id = coloured[i % coloured.length] ?? 'song-titles';
      const spec = PART_CATALOGUE[id];
      const fixed = enforcePartReadability({ [id]: { colour: hex() } }, colours, mode);
      const colour = fixed.parts[id]?.colour ?? '';
      if (spec.kind === 'surface') {
        expect(contrastRatio(colours.text, colour), `${id} #${String(i)}`).toBeGreaterThanOrEqual(7);
        expect(contrastRatio(colours.subtext, colour), `${id} #${String(i)}`).toBeGreaterThanOrEqual(4.5);
      } else {
        expect(contrastRatio(colour, colours[spec.background]), `${id} #${String(i)}`).toBeGreaterThanOrEqual(
          spec.minimum,
        );
      }
    }
  });
});
