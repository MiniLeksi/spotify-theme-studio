import { describe, expect, it } from 'vitest';
import { parseTheme, serialiseTheme } from '../engine/theme';
import { oneColourDesign, withParts } from './design';
import { checkName, choiceOf, newDesignId, NAME_MAX, readSaved, renamed, savedDesign, slugify } from './myDesigns';

const NOW = '2026-12-11T10:00:00.000Z';
const LATER = '2026-12-12T10:00:00.000Z';
const base = () => oneColourDesign({ seed: '#8b5cf6', mode: 'dark' }, NOW);

describe('ids', () => {
  it('slugify keeps letters and digits, joins words with "-", falls back to "design"', () => {
    expect(slugify('Night Drive 2!')).toBe('night-drive-2');
    expect(slugify('  Ünïcode — théme  ')).toBe('unicode-theme');
    expect(slugify('???')).toBe('design');
    expect(slugify('a'.repeat(60)).length).toBeLessThanOrEqual(24);
  });

  it('newDesignId follows the engine id rule (words + four hex digits)', () => {
    for (const name of ['Night Drive', '???', 'Ünï', 'x'.repeat(40)]) {
      const id = newDesignId(name, () => 0.5);
      expect(parseTheme({ ...JSON.parse(serialiseTheme(savedDesign(base(), name, id, NOW))) }).ok, id).toBe(true);
    }
  });

  it('different dice → different ids for the same name (two designs can share a name stem)', () => {
    expect(newDesignId('Night', () => 0.1)).not.toBe(newDesignId('Night', () => 0.9));
  });
});

describe('names', () => {
  it('trims and accepts a normal name', () => {
    expect(checkName('  Midnight mix  ', [])).toEqual({ ok: true, name: 'Midnight mix' });
  });
  it("refuses an empty name and one that is too long, in the owner's terms", () => {
    expect(checkName('   ', [])).toEqual({ ok: false, reason: 'empty' });
    expect(checkName('x'.repeat(NAME_MAX + 1), [])).toEqual({ ok: false, reason: 'too-long' });
    expect(checkName('x'.repeat(NAME_MAX), []).ok).toBe(true);
  });
  it("refuses a name that is already used (ignoring case), but not the design's own name when renaming", () => {
    expect(checkName('night DRIVE', ['Night Drive'])).toEqual({ ok: false, reason: 'taken' });
    expect(checkName('Night Drive', ['Night Drive'], 'Night Drive')).toEqual({ ok: true, name: 'Night Drive' });
  });
});

describe('saving and reading', () => {
  const design = withParts(base(), { 'song-titles': { size: 18, force: true } }, []);

  it('a saved design keeps colours, parts and the new name and id; it is not built-in', () => {
    const saved = savedDesign(design, 'Night Drive', 'night-drive-1a2b', NOW);
    expect(saved.name).toBe('Night Drive');
    expect(saved.id).toBe('night-drive-1a2b');
    expect(saved.colours).toEqual(design.colours);
    expect(saved.parts['song-titles']).toEqual({ size: 18, force: true });
    expect(saved.builtIn).toBeUndefined();
    expect(saved.createdAt).toBe(NOW);
  });

  it('readSaved reads good files, flags damaged ones with the reasons, and sorts by name', () => {
    const a = savedDesign(design, 'Zebra', 'zebra-1a2b', NOW);
    const b = savedDesign(design, 'apple', 'apple-3c4d', NOW);
    const entries = readSaved([
      { id: 'zebra-1a2b', json: serialiseTheme(a) },
      { id: 'broken-0000', json: '{not json' },
      { id: 'apple-3c4d', json: serialiseTheme(b) },
      { id: 'wrong-9999', json: JSON.stringify({ schemaVersion: 1, id: 'wrong-9999' }) },
    ]);
    expect(entries.map((e) => e.id)).toEqual(['apple-3c4d', 'zebra-1a2b', 'broken-0000', 'wrong-9999']);
    const broken = entries.find((e) => e.id === 'broken-0000');
    expect(broken && 'damaged' in broken && broken.damaged.length).toBeGreaterThan(0);
    const wrong = entries.find((e) => e.id === 'wrong-9999');
    expect(wrong && 'damaged' in wrong).toBe(true);
  });

  it('rename changes only the name and the update time', () => {
    const saved = savedDesign(design, 'Night Drive', 'night-drive-1a2b', NOW);
    const r = renamed(saved, 'Day Drive', LATER);
    expect(r).toEqual({ ...saved, name: 'Day Drive', updatedAt: LATER });
  });

  it('choiceOf returns the colour and mode of a colour-made design, and nothing for other sources', () => {
    const saved = savedDesign(design, 'Night Drive', 'night-drive-1a2b', NOW);
    expect(choiceOf(saved)).toEqual({ seed: '#8b5cf6', mode: 'dark' });
    expect(choiceOf({ ...saved, source: { kind: 'template', templateId: 'x' } })).toBeUndefined();
  });
});
