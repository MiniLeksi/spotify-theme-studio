import { describe, expect, it } from 'vitest';
import { contrastRatio } from './contrast';
import type { Colours } from './roles';
import { seededRandom } from './random';
import { schemeFromSeed } from './scheme';
import {
  checkWallpaperReadability,
  enforceWallpaperReadability,
  filteredPhotoColour,
  mixColours,
  photoFilterCss,
  WALLPAPER_DEFAULTS,
  type WallpaperLook,
} from './wallpaper';

const look = (overrides: Partial<WallpaperLook> = {}): WallpaperLook => ({ ...WALLPAPER_DEFAULTS, ...overrides });
const green = () => schemeFromSeed('#1db954', 'dark').colours;

describe('mixColours (one layer over another, as the browser blends it)', () => {
  it('black at 50 % over white is mid grey', () => {
    expect(mixColours('#ffffff', '#000000', 0.5)).toBe('#808080');
  });
  it('alpha 0 shows only the bottom, alpha 1 only the top', () => {
    expect(mixColours('#123456', '#abcdef', 0)).toBe('#123456');
    expect(mixColours('#123456', '#abcdef', 1)).toBe('#abcdef');
  });
});

describe("photoFilterCss (the CSS for the owner's six looks, visual-design.md §3)", () => {
  it.each([
    ['original', 'blur(16px)'],
    ['black-and-white', 'blur(16px) grayscale(1) contrast(1.1)'],
    ['duotone', 'blur(16px) contrast(1.2)'],
    ['vivid', 'blur(16px) saturate(1.7) contrast(1.1)'],
    ['faded', 'blur(16px) saturate(0.6) brightness(1.1) sepia(0.2)'],
  ] as const)('%s → %s (one filter list, so the blur is never dropped)', (filter, css) => {
    expect(photoFilterCss(filter, 16)).toBe(css);
  });

  it('no blur leaves only the look', () => {
    expect(photoFilterCss('original', 0)).toBe('none');
    expect(photoFilterCss('vivid', 0)).toBe('saturate(1.7) contrast(1.1)');
  });
});

describe("filteredPhotoColour (the engine's model of those CSS filters, worked from the Filter Effects formulas)", () => {
  const accent = '#1db954';
  it('original leaves colours alone', () => {
    expect(filteredPhotoColour('#3a7bd5', 'original', accent)).toBe('#3a7bd5');
  });
  it('black & white: red → its luminance grey, then contrast 1.1', () => {
    // grayscale: 0.2126 × 255 = 54.2; contrast(1.1): 54.2/255 × 1.1 − 0.05 = 0.1838 → 46.9 → 47 = 0x2f
    expect(filteredPhotoColour('#ff0000', 'black-and-white', accent)).toBe('#2f2f2f');
  });
  it('vivid leaves a mid grey grey (saturation has nothing to boost)', () => {
    expect(filteredPhotoColour('#808080', 'vivid', accent)).toBe('#808080');
  });
  it('faded turns white very slightly warm (sepia 0.2 lowers blue to 0.987)', () => {
    expect(filteredPhotoColour('#ffffff', 'faded', accent)).toBe('#fffffc');
  });
  it("duotone keeps the light and dark of the photo but takes the theme colour's hue", () => {
    expect(filteredPhotoColour('#ffffff', 'duotone', accent)).toBe('#ffffff');
    expect(filteredPhotoColour('#000000', 'duotone', accent)).toBe('#000000');
    const mid = filteredPhotoColour('#7f7f7f', 'duotone', accent);
    expect(mid).not.toBe('#7f7f7f');
    const [r, g, b] = [1, 3, 5].map((i) => Number.parseInt(mid.slice(i, i + 2), 16));
    expect(g).toBeGreaterThan(r ?? 0);
    expect(g).toBeGreaterThan(b ?? 0);
  });
});

describe('checkWallpaperReadability (rule C6)', () => {
  it('passes when the wallpaper is fully covered (dim 1 = the solid theme, already readable)', () => {
    expect(checkWallpaperReadability(green(), look({ dim: 1 }), ['#ffffff'])).toEqual([]);
  });

  it('fails a white photo behind a dark theme with no darkening, naming the layer', () => {
    const failures = checkWallpaperReadability(green(), look({ dim: 0 }), ['#ffffff']);
    expect(failures.length).toBeGreaterThan(0);
    expect(failures[0]).toMatchObject({ rule: 'C6', foreground: 'text', layer: 'frame' });
  });

  it('counts film grain as possibly lighter or darker by its strength', () => {
    const colours = green();
    const base = look({ dim: 0.6 });
    const passes = checkWallpaperReadability(colours, base, ['#6a6a6a']).length === 0;
    const withGrain = checkWallpaperReadability(colours, { ...base, grain: 1 }, ['#6a6a6a']).length === 0;
    expect(passes).toBe(true);
    expect(withGrain).toBe(false);
  });

  it('checks secondary text too (4.5:1)', () => {
    const colours = { ...green(), text: '#ffffff' };
    const failures = checkWallpaperReadability(colours, look({ dim: 0.3 }), ['#d0d0d0']);
    expect(failures.some((f) => f.foreground === 'subtext' && f.minimum === 4.5)).toBe(true);
  });
});

describe('enforceWallpaperReadability', () => {
  it('a white photo with no darkening: darkens the wallpaper just enough, and says so (vector 4)', () => {
    const fixed = enforceWallpaperReadability(green(), 'dark', look({ dim: 0 }), ['#ffffff']);
    expect(fixed.dim).toBeGreaterThan(0);
    expect(fixed.dim).toBeLessThanOrEqual(0.9);
    expect(checkWallpaperReadability(fixed.colours, look({ dim: fixed.dim }), ['#ffffff'])).toEqual([]);
    expect(checkWallpaperReadability(fixed.colours, look({ dim: fixed.dim - 0.01 }), ['#ffffff'])).not.toEqual([]);
    expect(fixed.colours).toEqual(green());
    expect(fixed.notes).toEqual([
      `The wallpaper was darkened to ${String(Math.round(fixed.dim * 100))} % so text stays readable over the photo.`,
    ]);
    expect(fixed.unresolved).toEqual([]);
  });

  it('changes nothing when the photo is already readable', () => {
    const fixed = enforceWallpaperReadability(green(), 'dark', look(), ['#202830']);
    expect(fixed).toEqual({ dim: WALLPAPER_DEFAULTS.dim, colours: green(), notes: [], unresolved: [] });
  });

  it('a black photo behind a light theme: covers it with the light colours', () => {
    const light = schemeFromSeed('#1db954', 'light').colours;
    const fixed = enforceWallpaperReadability(light, 'light', look({ dim: 0 }), ['#000000']);
    expect(fixed.dim).toBeGreaterThan(0);
    expect(checkWallpaperReadability(fixed.colours, look({ dim: fixed.dim }), ['#000000'])).toEqual([]);
  });

  it('when 90 % darkening is not enough, moves the text instead, and says so', () => {
    const grey = '#b0b0b0';
    const colours = Object.fromEntries(Object.entries(green()).map(([role]) => [role, grey])) as Colours;
    colours.text = '#222222';
    colours.subtext = '#222222';
    expect(contrastRatio('#222222', grey)).toBeGreaterThan(7);
    const fixed = enforceWallpaperReadability(colours, 'light', look({ dim: 0 }), ['#000000']);
    expect(fixed.dim).toBe(0.9);
    expect(fixed.colours.text).not.toBe('#222222');
    expect(contrastRatio(fixed.colours.text, '#000000')).toBeLessThan(contrastRatio('#222222', '#000000'));
    expect(fixed.notes).toContain('Main text made darker so it reads clearly over the photo.');
    expect(checkWallpaperReadability(fixed.colours, look({ dim: 0.9 }), ['#000000'])).toEqual([]);
  });

  it("counts Faded's dark edges: a white photo is fine behind a light theme until the corners darken", () => {
    const light = schemeFromSeed('#1db954', 'light').colours;
    expect(enforceWallpaperReadability(light, 'light', look({ dim: 0 }), ['#ffffff']).dim).toBe(0);
    expect(
      enforceWallpaperReadability(light, 'light', look({ dim: 0, filter: 'faded' }), ['#ffffff']).dim,
    ).toBeGreaterThan(0);
  });
  it('reports what it cannot fix instead of hiding it', () => {
    const grey = '#595959';
    const colours = Object.fromEntries(Object.entries(green()).map(([role]) => [role, grey])) as Colours;
    colours.text = '#ffffff';
    colours.subtext = '#ffffff';
    const fixed = enforceWallpaperReadability(colours, 'dark', look({ dim: 0 }), ['#ffffff']);
    expect(fixed.dim).toBe(0.9);
    expect(fixed.unresolved.length).toBeGreaterThan(0);
    expect(fixed.colours.text).toBe('#ffffff');
    expect(fixed.notes).toEqual(['The wallpaper was darkened to 90 % so text stays readable over the photo.']);
  });

  it("never lowers the owner's own darkening", () => {
    const fixed = enforceWallpaperReadability(green(), 'dark', look({ dim: 0.8 }), ['#ffffff']);
    expect(fixed.dim).toBe(0.8);
  });
});

describe('regression: strong film grain', () => {
  it('regression: full-strength grain over a white photo can still be made readable (found by the property test)', () => {
    for (const mode of ['dark', 'light'] as const) {
      const colours = schemeFromSeed('#50d86d', mode).colours;
      const fixed = enforceWallpaperReadability(colours, mode, look({ dim: 0, grain: 1 }), ['#ffffff', '#000000']);
      expect(fixed.unresolved, mode).toEqual([]);
    }
  });
});
describe('rule C6 always holds after enforcement (property test)', () => {
  it('300 seeded random themes, photos, looks and grain: every result is readable', () => {
    const next = seededRandom(406);
    const hex = () =>
      `#${[0, 0, 0]
        .map(() =>
          Math.floor(next() * 256)
            .toString(16)
            .padStart(2, '0'),
        )
        .join('')}`;
    const filters = ['original', 'black-and-white', 'duotone', 'vivid', 'faded'] as const;
    for (let i = 0; i < 300; i++) {
      const mode = i % 2 === 0 ? 'dark' : 'light';
      const fill = mode === 'light' ? 'light' : next() < 0.5 ? 'deep' : 'rich';
      const colours = schemeFromSeed(hex(), mode, fill).colours;
      const photo = Array.from({ length: 1 + Math.floor(next() * 6) }, hex);
      const wallpaper = look({
        dim: Math.round(next() * 90) / 100,
        filter: filters[i % filters.length] ?? 'original',
        grain: next() < 0.5 ? 0 : Math.round(next() * 100) / 100,
      });
      const fixed = enforceWallpaperReadability(colours, mode, wallpaper, photo);
      expect(fixed.unresolved, `case ${String(i)}`).toEqual([]);
      expect(
        checkWallpaperReadability(fixed.colours, { ...wallpaper, dim: fixed.dim }, photo),
        `case ${String(i)}`,
      ).toEqual([]);
    }
  });
});
