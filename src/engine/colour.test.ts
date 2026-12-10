import { describe, expect, it } from 'vitest';
import { hexToOklch, inGamut, oklchToHex, oklchToRgb, parseHex, rgbToOklab, toHex } from './colour';
import { seededRandom } from './random';

// Reference OKLab values: Björn Ottosson, "A perceptual color space for image processing" (2020), and the
// CSS Color 4 spec examples. Independent of our code, so these tests can disagree with it.
const OKLAB_REFERENCE: [string, number, number, number][] = [
  ['#ffffff', 1.0, 0.0, 0.0],
  ['#000000', 0.0, 0.0, 0.0],
  ['#ff0000', 0.62796, 0.22486, 0.12585],
  ['#00ff00', 0.86644, -0.23389, 0.1795],
  ['#0000ff', 0.45201, -0.03246, -0.31153],
];

describe('parseHex', () => {
  it('reads #rrggbb, rrggbb and #rgb in any case', () => {
    expect(parseHex('#1DB954')).toEqual({ r: 0x1d / 255, g: 0xb9 / 255, b: 0x54 / 255 });
    expect(parseHex('1db954')).toEqual(parseHex('#1db954'));
    expect(parseHex('#fa0')).toEqual(parseHex('#ffaa00'));
  });

  it.each(['', '#12345', '#gggggg', 'red', '#1234567', ' #123456'])('rejects %j with a readable message', (bad) => {
    expect(() => parseHex(bad)).toThrow(/is not a colour/);
  });
});

describe('toHex', () => {
  it('writes lowercase #rrggbb and rounds to the nearest step', () => {
    expect(toHex({ r: 1, g: 0.5, b: 0 })).toBe('#ff8000');
    expect(toHex(parseHex('#ABCDEF'))).toBe('#abcdef');
  });

  it('clips out-of-range channels instead of producing invalid hex', () => {
    expect(toHex({ r: 1.2, g: -0.1, b: 0.5 })).toBe('#ff0080');
  });
});

describe('rgbToOklab', () => {
  it.each(OKLAB_REFERENCE)('matches the published OKLab value of %s', (hex, l, a, b) => {
    const lab = rgbToOklab(parseHex(hex));
    expect(lab.l).toBeCloseTo(l, 4);
    expect(lab.a).toBeCloseTo(a, 4);
    expect(lab.b).toBeCloseTo(b, 4);
  });
});

describe('hexToOklch', () => {
  it('gives red its known hue (≈ 29.2°) and chroma (≈ 0.258)', () => {
    const red = hexToOklch('#ff0000');
    expect(red.l).toBeCloseTo(0.628, 3);
    expect(red.c).toBeCloseTo(0.2577, 3);
    expect(red.h).toBeCloseTo(29.23, 1);
  });

  it('gives greys zero chroma and hue 0 (hue is meaningless without colour)', () => {
    for (const grey of ['#000000', '#808080', '#ffffff']) {
      const g = hexToOklch(grey);
      expect(g.c).toBeLessThan(1e-4);
      expect(g.h).toBe(0);
    }
  });

  it('round-trips 1,000 seeded random colours to the same hex (±1 per channel)', () => {
    const next = seededRandom(2026);
    for (let i = 0; i < 1000; i++) {
      const byte = () => Math.floor(next() * 256);
      const [r, g, b] = [byte(), byte(), byte()];
      const back = parseHex(oklchToHex(hexToOklch(toHex({ r: r / 255, g: g / 255, b: b / 255 }))));
      expect(Math.abs(back.r * 255 - r)).toBeLessThanOrEqual(1);
      expect(Math.abs(back.g * 255 - g)).toBeLessThanOrEqual(1);
      expect(Math.abs(back.b * 255 - b)).toBeLessThanOrEqual(1);
    }
  });
});

describe('oklchToHex (gamut clamping)', () => {
  it('keeps an in-gamut colour unchanged', () => {
    expect(oklchToHex(hexToOklch('#1db954'))).toBe('#1db954');
  });

  it('brings an impossible colour into sRGB by lowering chroma only (lightness and hue kept)', () => {
    const wanted = { l: 0.7, c: 0.4, h: 150 }; // far more colourful green than a screen can show
    expect(inGamut(oklchToRgb(wanted))).toBe(false);
    const got = hexToOklch(oklchToHex(wanted));
    expect(got.l).toBeCloseTo(0.7, 2);
    expect(Math.abs(got.h - 150)).toBeLessThan(2);
    expect(got.c).toBeLessThan(0.4);
  });

  it('lowers chroma no more than needed (a little more would leave the gamut)', () => {
    const got = hexToOklch(oklchToHex({ l: 0.7, c: 0.4, h: 150 }));
    expect(inGamut(oklchToRgb({ l: 0.7, c: got.c + 0.01, h: 150 }))).toBe(false);
  });

  it('clamps lightness to 0…1 (pure black and white at the ends)', () => {
    expect(oklchToHex({ l: 1.3, c: 0.1, h: 20 })).toBe('#ffffff');
    expect(oklchToHex({ l: -0.2, c: 0.1, h: 20 })).toBe('#000000');
  });
});
