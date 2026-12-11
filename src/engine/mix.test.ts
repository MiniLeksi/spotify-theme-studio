import { describe, expect, it } from 'vitest';
import { checkReadability } from './contrast';
import { applyTemplateLayer, copyPartStyle, switchOffPart } from './mix';
import { enforcePartReadability } from './partStyles';
import { schemeFromSeed } from './scheme';
import { templateById, TEMPLATES } from './templates';
import { SCHEMA_VERSION, type Theme } from './theme';

const midnight = templateById('midnight-0a01') as Theme;
const sakura = templateById('sakura-0a04') as Theme;
const NOW = '2026-12-11T10:00:00.000Z';

/** The owner's own design: green colours, a Windows font on song titles, an icon. */
function mine(): Theme {
  return {
    schemaVersion: SCHEMA_VERSION,
    id: 'mine-1a2b',
    name: 'Mine',
    source: { kind: 'colour', seed: '#1db954', fill: 'deep' },
    mode: 'dark',
    colours: schemeFromSeed('#1db954', 'dark').colours,
    parts: { 'song-titles': { font: 'georgia', size: 18 } },
    fonts: [{ id: 'georgia', family: 'Georgia', source: 'windows', weights: [400, 700] }],
    icons: { 'play-button': { asset: 'pack:test/play', mode: 'mask' } } as Theme['icons'],
    adjustments: [],
    createdAt: NOW,
    updatedAt: NOW,
  };
}

describe('applyTemplateLayer', () => {
  it('"colours" takes the template\'s colours and mode only; parts, fonts and icons stay mine', () => {
    const out = applyTemplateLayer(mine(), sakura, 'colours');
    expect(out.colours).toEqual(sakura.colours);
    expect(out.mode).toBe(sakura.mode);
    expect(out.parts['song-titles']).toEqual({ font: 'georgia', size: 18 });
    expect(out.fonts).toEqual(mine().fonts);
    expect(out.icons).toEqual(mine().icons);
    expect(out.id).toBe('mine-1a2b');
  });

  it('"fonts-and-shapes" takes the template\'s parts and fonts only; colours and icons stay mine', () => {
    const out = applyTemplateLayer(mine(), sakura, 'fonts-and-shapes');
    expect(out.colours).toEqual(mine().colours);
    expect(out.parts).toEqual(sakura.parts);
    expect(out.fonts).toEqual(sakura.fonts);
    expect(out.icons).toEqual(mine().icons);
  });

  it('"icons" takes the template\'s icons only', () => {
    const out = applyTemplateLayer(mine(), sakura, 'icons');
    expect(out.icons).toEqual(sakura.icons);
    expect(out.colours).toEqual(mine().colours);
    expect(out.parts).toEqual(mine().parts);
  });

  it('"all" is the whole template, remembered as its source, under the design\'s own id and name', () => {
    const out = applyTemplateLayer(mine(), midnight, 'all');
    expect(out.colours).toEqual(midnight.colours);
    expect(out.parts).toEqual(midnight.parts);
    expect(out.fonts).toEqual(midnight.fonts);
    expect(out.source).toEqual(midnight.source);
    expect(out.id).toBe('mine-1a2b');
    expect(out.name).toBe('Mine');
    expect(out.builtIn).toBeUndefined();
  });

  it('does not change its inputs', () => {
    const design = mine();
    const copy = JSON.stringify(design);
    applyTemplateLayer(design, sakura, 'all');
    expect(JSON.stringify(design)).toBe(copy);
  });

  it("regression: a part colour of mine that the template's new colours make unreadable is fixed, with a note", () => {
    const design: Theme = { ...mine(), parts: { 'song-titles': { colour: '#ffffff' } } };
    const light = templateById('paper-light-0a08') as Theme;
    const out = applyTemplateLayer(design, light, 'colours');
    const fixed = enforcePartReadability(out.parts, out.colours, out.mode);
    expect(fixed.notes).toEqual([]); // already fixed
    expect(out.parts['song-titles']?.colour).not.toBe('#ffffff');
    expect(out.adjustments.some((n) => n.startsWith('Song titles'))).toBe(true);
    expect(checkReadability(out.colours)).toEqual([]);
  });

  it('every template can be applied in every layer without breaking readability', () => {
    for (const t of TEMPLATES)
      for (const layer of ['all', 'colours', 'fonts-and-shapes', 'icons'] as const)
        expect(checkReadability(applyTemplateLayer(mine(), t, layer).colours), `${t.name} ${layer}`).toEqual([]);
  });
});

describe('copyPartStyle', () => {
  it("copies one part's style from a template, noting where it came from, and brings the font along", () => {
    const out = copyPartStyle(mine(), sakura, 'big-headings');
    expect(out.parts['big-headings']).toEqual({ ...sakura.parts['big-headings'], from: sakura.id });
    expect(out.fonts.map((f) => f.id)).toEqual(expect.arrayContaining(['georgia', 'playfair-display']));
    expect(out.parts['song-titles']).toEqual(mine().parts['song-titles']);
  });

  it('does not add a font twice, and adds none when the style uses none', () => {
    const once = copyPartStyle(mine(), sakura, 'big-headings');
    const twice = copyPartStyle(once, sakura, 'headings');
    expect(twice.fonts.filter((f) => f.id === 'playfair-display')).toHaveLength(1);
    const noFont = copyPartStyle(mine(), sakura, 'cards');
    expect(noFont.fonts).toEqual(mine().fonts);
  });

  it('a part the template does not style removes my style of it (it copies "nothing")', () => {
    const out = copyPartStyle(mine(), sakura, 'song-titles');
    expect(out.parts['song-titles']).toBeUndefined();
  });
});

describe('switchOffPart', () => {
  it("marks the part off, so it falls back to Spotify's own style", () => {
    const out = switchOffPart(mine(), 'song-titles');
    expect(out.parts['song-titles']).toEqual({ off: true });
    expect(mine().parts['song-titles']).toEqual({ font: 'georgia', size: 18 });
  });
});
