import { describe, expect, it } from 'vitest';
import { hexToOklch, parseHex } from './colour';
import { checkReadability, contrastRatio, labelOn } from './contrast';
import { extractPalette, pickAccent, schemeFromPhoto, type Swatch } from './extract';
import { seededRandom } from './random';
import { schemeFromSeed } from './scheme';

type Paint = (x: number, y: number) => readonly [r: number, g: number, b: number, a?: number];

/** An RGBA pixel buffer like a canvas ImageData gives, painted by `paint` (channels 0–255). */
function image(width: number, height: number, paint: Paint): Uint8ClampedArray {
  const pixels = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const [r, g, b, a = 255] = paint(x, y);
      pixels.set([r, g, b, a], (y * width + x) * 4);
    }
  }
  return pixels;
}

const rgb255 = (hex: string) => {
  const { r, g, b } = parseHex(hex);
  return [Math.round(r * 255), Math.round(g * 255), Math.round(b * 255)] as const;
};

const NAVY = '#101828';
const GREEN = '#1db954';
const BEIGE = '#c8b89a';
const ORANGE = '#ff7a1a';

describe('extractPalette', () => {
  it('finds both colours of a two-colour picture, the bigger area first (dominant)', () => {
    const pixels = image(64, 64, (x) => rgb255(x < 48 ? NAVY : GREEN));
    expect(extractPalette(pixels, 64, 64)).toEqual([
      { hex: NAVY, share: 0.75 },
      { hex: GREEN, share: 0.25 },
    ]);
  });

  it('returns at most k swatches, biggest first, with shares adding up to the whole picture', () => {
    const next = seededRandom(7);
    const pixels = image(40, 40, () => [next() * 255, next() * 255, next() * 255]);
    const swatches = extractPalette(pixels, 40, 40);
    expect(swatches).toHaveLength(6);
    expect(swatches.reduce((sum, s) => sum + s.share, 0)).toBeCloseTo(1, 9);
    const shares = swatches.map((s) => s.share);
    expect(shares).toEqual([...shares].sort((p, q) => q - p));
    expect(extractPalette(pixels, 40, 40, 3)).toHaveLength(3);
  });

  it('spreads a black-to-white gradient into six greys from dark to light', () => {
    const pixels = image(128, 8, (x) => [x * 2, x * 2, x * 2]);
    const swatches = extractPalette(pixels, 128, 8);
    expect(swatches).toHaveLength(6);
    const lightness = swatches.map((s) => hexToOklch(s.hex).l).sort((p, q) => p - q);
    for (const s of swatches) expect(hexToOklch(s.hex).c).toBeLessThan(0.01);
    expect(lightness[0]).toBeLessThan(0.3);
    expect(lightness[5]).toBeGreaterThan(0.8);
    for (let i = 1; i < 6; i++) expect((lightness[i] ?? 0) - (lightness[i - 1] ?? 0)).toBeGreaterThan(0.05);
  });

  it('keeps a red-to-blue gradient on the red-purple-blue side of the colour wheel', () => {
    const pixels = image(128, 8, (x) => [255 - x * 2, 0, x * 2]);
    for (const { hex } of extractPalette(pixels, 128, 8)) {
      const { h } = hexToOklch(hex);
      expect(h >= 260 || h <= 35, `${hex} has hue ${String(h)}`).toBe(true);
    }
  });

  it('gives a small but distinct colour its own swatch (k-means++ start)', () => {
    const next = seededRandom(5);
    const pixels = image(100, 100, (x) =>
      x >= 99 ? [230, 20, 30] : [20 + next() * 60, 60 + next() * 80, 140 + next() * 100],
    );
    const reds = extractPalette(pixels, 100, 100).filter((s) => {
      const { h, c } = hexToOklch(s.hex);
      return c > 0.15 && (h < 40 || h > 340);
    });
    expect(reds).toHaveLength(1);
    expect(reds[0]?.share).toBeCloseTo(0.01, 3);
  });
  it('settles each colour on the average of its area, not on one sample pixel', () => {
    // Two blobs of noise centred on known colours (±30 per channel): each swatch must land near its blob's centre.
    const next = seededRandom(9);
    const jitter = (v: number) => v + (next() - 0.5) * 60;
    const centres = [
      [60, 90, 170],
      [200, 120, 60],
    ] as const;
    const pixels = image(80, 80, (x) => {
      const [r, g, b] = centres[x < 40 ? 0 : 1];
      return [jitter(r), jitter(g), jitter(b)];
    });
    const found = extractPalette(pixels, 80, 80, 2).map((s) => rgb255(s.hex));
    for (const centre of centres) {
      const closest = Math.min(...found.map((f) => Math.max(...f.map((v, i) => Math.abs(v - (centre[i] ?? 0))))));
      expect(closest, `centre ${centre.join(',')}`).toBeLessThanOrEqual(4);
    }
  });

  it('ignores see-through pixels', () => {
    const pixels = image(10, 10, (x) => (x < 5 ? [255, 0, 0, 0] : [...rgb255(GREEN), 255]));
    expect(extractPalette(pixels, 10, 10)).toEqual([{ hex: GREEN, share: 1 }]);
  });

  it('gives no swatches for a fully see-through picture', () => {
    expect(
      extractPalette(
        image(4, 4, () => [10, 20, 30, 0]),
        4,
        4,
      ),
    ).toEqual([]);
  });

  it('is deterministic: the same pixels always give the same palette', () => {
    const noise = (seed: number) => {
      const next = seededRandom(seed);
      return image(64, 64, () => [next() * 255, next() * 120, next() * 255]);
    };
    expect(extractPalette(noise(3), 64, 64)).toEqual(extractPalette(noise(3), 64, 64));
    expect(extractPalette(noise(3), 64, 64)).not.toEqual(extractPalette(noise(4), 64, 64));
  });

  it('refuses a pixel buffer that does not match the size', () => {
    expect(() => extractPalette(new Uint8ClampedArray(12), 2, 2)).toThrow(
      'Expected 16 bytes for a 2×2 picture (4 per pixel), got 12.',
    );
  });

  it('refuses a palette size below 1', () => {
    expect(() => extractPalette(new Uint8ClampedArray(4), 1, 1, 0)).toThrow(
      'k must be a whole number from 1 to 16, not 0.',
    );
  });
});

describe('pickAccent', () => {
  it('picks a small vivid colour over a big dull one', () => {
    const pixels = image(100, 10, (x) => rgb255(x < 90 ? BEIGE : ORANGE));
    const swatches = extractPalette(pixels, 100, 10);
    expect(swatches.map((s) => s.hex)).toEqual([BEIGE, ORANGE]);
    expect(pickAccent(swatches)).toBe(1);
  });

  it('prefers a vivid mid-tone over a vivid near-black', () => {
    // The violet is more colourful and covers far more of the picture, but is too dark to make a good button.
    const violet = '#1e0070';
    expect(hexToOklch(violet).c).toBeGreaterThan(hexToOklch(ORANGE).c * 0.8);
    expect(hexToOklch(violet).l).toBeLessThan(0.3);
    const swatches: Swatch[] = [
      { hex: violet, share: 0.7 },
      { hex: '#777777', share: 0.2 },
      { hex: ORANGE, share: 0.1 },
    ];
    expect(pickAccent(swatches)).toBe(2);
  });

  it('uses the dominant colour when the picture is (nearly) grey', () => {
    const next = seededRandom(11);
    const pixels = image(64, 64, () => {
      const v = 60 + next() * 140;
      return [v + 3, v, v - 2];
    });
    const swatches = extractPalette(pixels, 64, 64);
    for (const s of swatches) expect(hexToOklch(s.hex).c).toBeLessThan(0.03);
    expect(pickAccent(swatches)).toBe(0);
  });

  it('refuses an empty palette', () => {
    expect(() => pickAccent([])).toThrow('The picture has no colours to choose from.');
  });
});

describe('schemeFromPhoto', () => {
  const photo: Swatch[] = [
    { hex: NAVY, share: 0.6 },
    { hex: BEIGE, share: 0.3 },
    { hex: ORANGE, share: 0.1 },
  ];

  it('a one-colour photo gives exactly the one-colour scheme', () => {
    const result = schemeFromPhoto([{ hex: GREEN, share: 1 }], { mode: 'dark' });
    expect(result).toEqual({ ...schemeFromSeed(GREEN, 'dark'), accentIndex: 0 });
  });

  it('tints the backgrounds with the dominant colour and uses the accent for buttons', () => {
    const result = schemeFromPhoto(photo, { mode: 'dark' });
    expect(result.accentIndex).toBe(2);
    expect(result.colours.button).toBe(schemeFromSeed(ORANGE, 'dark').colours.button);
    expect(result.colours.main).toBe(schemeFromSeed(NAVY, 'dark').colours.main);
    expect(result.colours.sidebar).toBe(schemeFromSeed(NAVY, 'dark').colours.sidebar);
  });

  it('lets the owner choose another swatch as the accent', () => {
    const result = schemeFromPhoto(photo, { mode: 'light', accentIndex: 1 });
    expect(result.accentIndex).toBe(1);
    expect(result.colours.button).toBe(schemeFromSeed(BEIGE, 'light').colours.button);
    expect(result.colours.main).toBe(schemeFromSeed(NAVY, 'light').colours.main);
  });

  it('honours the Rich fill', () => {
    const result = schemeFromPhoto(photo, { mode: 'dark', fill: 'rich' });
    expect(result.colours.main).toBe(schemeFromSeed(NAVY, 'dark', 'rich').colours.main);
  });

  it('refuses an accent index that is not one of the swatches', () => {
    expect(() => schemeFromPhoto(photo, { mode: 'dark', accentIndex: 3 })).toThrow(
      'accentIndex 3 is not one of the 3 swatches.',
    );
  });

  it('refuses an empty palette', () => {
    expect(() => schemeFromPhoto([], { mode: 'dark' })).toThrow('The picture has no colours to choose from.');
  });

  it('every photo scheme passes the readability rules (400 seeded random photos)', () => {
    const next = seededRandom(2026);
    const hex = () =>
      `#${[0, 0, 0]
        .map(() =>
          Math.floor(next() * 256)
            .toString(16)
            .padStart(2, '0'),
        )
        .join('')}`;
    let adjusted = 0;
    for (let i = 0; i < 400; i++) {
      const swatches = Array.from({ length: 1 + Math.floor(next() * 6) }, () => ({ hex: hex(), share: next() }));
      const mode = i % 2 === 0 ? 'dark' : 'light';
      const result = schemeFromPhoto(swatches, { mode, accentIndex: Math.floor(next() * swatches.length) });
      expect(result.unresolved, `photo ${String(i)}`).toEqual([]);
      expect(checkReadability(result.colours), `photo ${String(i)}`).toEqual([]);
      expect(
        contrastRatio(labelOn(result.colours.button), result.colours.button),
        `photo ${String(i)}`,
      ).toBeGreaterThanOrEqual(4.5);
      if (result.adjustments.length > 0) adjusted++;
    }
    expect(adjusted).toBe(0);
  });
});
