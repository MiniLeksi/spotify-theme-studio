import { describe, expect, it } from 'vitest';
import { ICON_IDS } from '../engine/icons';
import { renderIcons } from '../engine/icons';
import { sanitiseSvg } from '../engine/svg';
import { parseTheme, type Theme } from '../engine/theme';
import { oneColourDesign } from './design';
import { ICON_PACKS, iconDataUri, iconsFromPack, packSvg, parsePackAsset } from './iconPacks';

const theme = (icons: Theme['icons']): Theme => ({
  ...oneColourDesign({ seed: '#1db954', mode: 'dark' }, '2026-12-11T00:00:00Z'),
  icons,
});

describe('built-in icon packs', () => {
  it('there are at least three, each with a plain name', () => {
    expect(ICON_PACKS.length).toBeGreaterThanOrEqual(3);
    for (const pack of ICON_PACKS) expect(pack.name.length).toBeGreaterThan(2);
    expect(new Set(ICON_PACKS.map((p) => p.id)).size).toBe(ICON_PACKS.length);
  });

  it.each(ICON_PACKS.map((p) => p.id))('%s covers every catalogue icon with a clean, valid SVG', (pack) => {
    for (const id of ICON_IDS) {
      const svg = packSvg(pack, id);
      expect(svg, `${pack}/${id}`).toMatch(/^<svg [^>]*viewBox="0 0 24 24"/);
      // Our own pictures must pass the same cleaner the owner's uploads go through.
      expect(sanitiseSvg(svg).ok, `${pack}/${id}`).toBe(true);
    }
  });

  it('the packs really look different from each other', () => {
    for (const id of ICON_IDS) {
      const all = ICON_PACKS.map((p) => packSvg(p.id, id));
      expect(new Set(all).size, id).toBe(all.length);
    }
  });

  it('iconsFromPack sets every icon as a stencil that the theme format accepts', () => {
    const icons = iconsFromPack('rounded');
    expect(Object.keys(icons).sort()).toEqual([...ICON_IDS].sort());
    expect(icons.play).toEqual({ asset: 'pack:rounded/play', mode: 'mask' });
    expect(parseTheme(JSON.parse(JSON.stringify(theme(icons)))).ok).toBe(true);
  });

  it('parsePackAsset reads pack:<pack>/<icon> and nothing else', () => {
    expect(parsePackAsset('pack:bold/heart')).toEqual({ pack: 'bold', icon: 'heart' });
    expect(parsePackAsset('pack:nope/heart')).toBeUndefined();
    expect(parsePackAsset('pack:bold/rocket')).toBeUndefined();
    expect(parsePackAsset('assets/icons/x.svg')).toBeUndefined();
  });

  it('a pack icon becomes a base64 SVG data URI the renderer accepts', () => {
    const uri = iconDataUri('solid', 'play');
    expect(uri).toMatch(/^data:image\/svg\+xml;base64,[A-Za-z0-9+/]+=*$/);
    const css = renderIcons(theme({ play: { asset: 'pack:solid/play', mode: 'mask' } }), { play: uri });
    expect(css).toContain('mask: url("data:image/svg+xml;base64,');
  });
});
