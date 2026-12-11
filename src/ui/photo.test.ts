import { describe, expect, it } from 'vitest';
import { extractPalette } from '../engine/extract';
import { checkReadability } from '../engine/contrast';
import { parseTheme } from '../engine/theme';
import { WALLPAPER_DEFAULTS } from '../engine/wallpaper';
import {
  DEFAULT_PHOTO_SETTINGS,
  MAX_PHOTO_BYTES,
  PENDING_IMAGE,
  checkPhotoFile,
  photoDesign,
  photoKey,
  withImage,
} from './photo';

/** A 16×16 picture: left half one colour, right half another. */
function halves(left: [number, number, number], right: [number, number, number]) {
  const pixels = new Uint8ClampedArray(16 * 16 * 4);
  for (let y = 0; y < 16; y += 1)
    for (let x = 0; x < 16; x += 1) {
      const c = x < 8 ? left : right;
      pixels.set([c[0], c[1], c[2], 255], (y * 16 + x) * 4);
    }
  return pixels;
}
const NOW = '2026-12-11T12:00:00.000Z';
const swatchesOf = (pixels: Uint8ClampedArray) => extractPalette(pixels, 16, 16);

describe('checkPhotoFile', () => {
  it('accepts jpg, png and webp up to 30 MB', () => {
    for (const type of ['image/jpeg', 'image/png', 'image/webp'])
      expect(checkPhotoFile({ type, size: 1000 })).toBeUndefined();
    expect(checkPhotoFile({ type: 'image/jpeg', size: MAX_PHOTO_BYTES })).toBeUndefined();
  });
  it('says "size" above 30 MB and "type" for anything else', () => {
    expect(checkPhotoFile({ type: 'image/jpeg', size: MAX_PHOTO_BYTES + 1 })).toBe('size');
    for (const type of ['image/gif', 'application/pdf', 'text/plain', 'image/svg+xml'])
      expect(checkPhotoFile({ type, size: 10 })).toBe('type');
  });
  it('an empty file is "unreadable"; a missing type is judged by the name', () => {
    expect(checkPhotoFile({ type: 'image/png', size: 0 })).toBe('unreadable');
    expect(checkPhotoFile({ type: '', size: 10, name: 'holiday.JPG' })).toBeUndefined();
    expect(checkPhotoFile({ type: '', size: 10, name: 'holiday.exe' })).toBe('type');
  });
});

describe('photoKey', () => {
  it('is 8 hex characters, the same for the same picture and different for another', () => {
    expect(photoKey('/9j/AAAA')).toMatch(/^[0-9a-f]{8}$/);
    expect(photoKey('/9j/AAAA')).toBe(photoKey('/9j/AAAA'));
    expect(photoKey('/9j/AAAA')).not.toBe(photoKey('/9j/AAAB'));
  });
});

describe('photoDesign', () => {
  const pixels = halves([200, 40, 40], [30, 60, 160]);
  const swatches = swatchesOf(pixels);

  it('makes a valid, readable design with a photo source and an id that follows the rule', () => {
    const { theme } = photoDesign('abcdef12', swatches, 'dark', DEFAULT_PHOTO_SETTINGS, NOW);
    const parsed = parseTheme(withImage(theme, 'images/' + 'a'.repeat(64) + '.jpg'));
    expect(parsed.ok, parsed.ok ? '' : parsed.error.join('; ')).toBe(true);
    expect(theme.id).toMatch(/^photo-abcdef12-a\d-da00$/);
    expect(theme.source.kind).toBe('photo');
    expect(checkReadability(theme.colours)).toEqual([]);
  });

  it('light mode changes the id and the colours', () => {
    const dark = photoDesign('abcdef12', swatches, 'dark', DEFAULT_PHOTO_SETTINGS, NOW).theme;
    const light = photoDesign('abcdef12', swatches, 'light', DEFAULT_PHOTO_SETTINGS, NOW).theme;
    expect(light.id).toMatch(/-f100$/);
    expect(light.colours.main).not.toBe(dark.colours.main);
  });

  it('clicking a swatch changes the accent, and the design records which swatch it was', () => {
    const a = photoDesign('abcdef12', swatches, 'dark', { ...DEFAULT_PHOTO_SETTINGS, accentIndex: 0 }, NOW).theme;
    const b = photoDesign('abcdef12', swatches, 'dark', { ...DEFAULT_PHOTO_SETTINGS, accentIndex: 1 }, NOW).theme;
    expect(a.source.kind === 'photo' && a.source.accentIndex).toBe(0);
    expect(b.source.kind === 'photo' && b.source.accentIndex).toBe(1);
    expect(a.colours.button).not.toBe(b.colours.button);
    expect(a.id).not.toBe(b.id);
  });

  it("with the wallpaper off there is no active wallpaper and the owner's darken value is kept", () => {
    const { theme, dim } = photoDesign(
      'abcdef12',
      swatches,
      'dark',
      { ...DEFAULT_PHOTO_SETTINGS, look: { ...WALLPAPER_DEFAULTS, dim: 0.3 } },
      NOW,
    );
    expect(theme.wallpaper?.enabled).toBe(false);
    expect(dim).toBe(0.3);
  });

  it('with the wallpaper on, the look is carried into the design', () => {
    const settings = {
      ...DEFAULT_PHOTO_SETTINGS,
      wallpaperOn: true,
      look: { blur: 24, dim: 0.7, filter: 'vivid' as const, grain: 0.4 },
    };
    const { theme } = photoDesign('abcdef12', swatches, 'dark', settings, NOW);
    expect(theme.wallpaper).toMatchObject({
      enabled: true,
      blur: 24,
      filter: 'vivid',
      grain: 0.4,
      image: PENDING_IMAGE,
    });
    expect(theme.wallpaper?.dim).toBeGreaterThanOrEqual(0.7);
  });

  it('a white photo with no darkening: the engine raises the darkening, the design and the returned value agree, and a note says so', () => {
    const white = swatchesOf(halves([255, 255, 255], [250, 250, 250]));
    const settings = {
      ...DEFAULT_PHOTO_SETTINGS,
      wallpaperOn: true,
      look: { ...WALLPAPER_DEFAULTS, dim: 0 },
    };
    const { theme, dim, notes } = photoDesign('abcdef12', white, 'dark', settings, NOW);
    expect(dim).toBeGreaterThan(0);
    expect(theme.wallpaper?.dim).toBe(dim);
    expect(notes.length).toBeGreaterThan(0);
    for (const note of notes) expect(theme.adjustments).toContain(note);
  });

  it("never lowers the owner's darkening", () => {
    const settings = { ...DEFAULT_PHOTO_SETTINGS, wallpaperOn: true, look: { ...WALLPAPER_DEFAULTS, dim: 0.85 } };
    expect(photoDesign('abcdef12', swatches, 'dark', settings, NOW).dim).toBeGreaterThanOrEqual(0.85);
  });
});

describe('withImage', () => {
  it('points the source and the wallpaper at the saved file, leaving everything else', () => {
    const { theme } = photoDesign(
      'abcdef12',
      swatchesOf(halves([9, 9, 9], [200, 10, 10])),
      'dark',
      { ...DEFAULT_PHOTO_SETTINGS, wallpaperOn: true },
      NOW,
    );
    const saved = withImage(theme, 'images/x.jpg');
    expect(saved.source.kind === 'photo' && saved.source.image).toBe('images/x.jpg');
    expect(saved.wallpaper?.image).toBe('images/x.jpg');
    expect({ ...saved, source: theme.source, wallpaper: theme.wallpaper }).toEqual(theme);
  });
});
