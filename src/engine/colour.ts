// Colour maths: hex ⇄ sRGB ⇄ linear light ⇄ OKLab ⇄ OKLCH, plus gamut clamping.
// Why OKLCH: equal L looks equally bright for every hue, so the generator can reason about readability in L
// alone (docs/explanation/colour-engine.md, ADR-0005). Matrices: Björn Ottosson's OKLab reference (2020).

/** sRGB colour, gamma-encoded as on screen, each channel 0…1 (may stray outside before clamping). */
export interface Rgb {
  r: number;
  g: number;
  b: number;
}

/** OKLab: l = perceived lightness 0…1, a = green↔red, b = blue↔yellow. */
export interface Oklab {
  l: number;
  a: number;
  b: number;
}

/** OKLCH: l = lightness 0…1, c = colourfulness (chroma, ≥ 0, ~0.37 max on screens), h = hue in degrees 0…360. */
export interface Oklch {
  l: number;
  c: number;
  h: number;
}

const HEX = /^#?([0-9a-f]{6}|[0-9a-f]{3})$/i;

/** Below this chroma a colour is grey and its hue is meaningless, so it is reported as 0. */
const GREY_CHROMA = 1e-6;

/** Rounding slack when deciding whether a computed colour is displayable. */
const GAMUT_EPSILON = 1e-6;

/**
 * Reads a hex colour (`#rrggbb`, `rrggbb` or `#rgb`, any case).
 *
 * @example
 * parseHex('#1db954'); // { r: 0.113…, g: 0.725…, b: 0.329… }
 * @throws RangeError with a readable message for anything else.
 */
export function parseHex(hex: string): Rgb {
  const match = HEX.exec(hex);
  if (!match?.[1]) throw new RangeError(`"${hex}" is not a colour: expected #rrggbb, for example #1db954`);
  let digits = match[1];
  if (digits.length === 3) digits = digits.replace(/./g, '$&$&'); // #abc → #aabbcc
  const value = Number.parseInt(digits, 16);
  return { r: ((value >> 16) & 0xff) / 255, g: ((value >> 8) & 0xff) / 255, b: (value & 0xff) / 255 };
}

/**
 * Writes an sRGB colour as lowercase `#rrggbb`, clipping each channel to 0…1 first.
 *
 * @example
 * toHex({ r: 1, g: 0.5, b: 0 }); // '#ff8000'
 */
export function toHex({ r, g, b }: Rgb): string {
  const byte = (v: number) =>
    Math.round(Math.min(1, Math.max(0, v)) * 255)
      .toString(16)
      .padStart(2, '0');
  return `#${byte(r)}${byte(g)}${byte(b)}`;
}

/** Screen value → linear light (the sRGB transfer curve). */
export function srgbToLinear(v: number): number {
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
}

/** Linear light → screen value. Sign-preserving so out-of-gamut colours stay detectable. */
export function linearToSrgb(v: number): number {
  const sign = v < 0 ? -1 : 1;
  const x = Math.abs(v);
  return sign * (x <= 0.0031308 ? x * 12.92 : 1.055 * x ** (1 / 2.4) - 0.055);
}

/**
 * sRGB → OKLab.
 *
 * @example
 * rgbToOklab(parseHex('#ff0000')); // { l: 0.628, a: 0.225, b: 0.126 }
 */
export function rgbToOklab({ r, g, b }: Rgb): Oklab {
  const lr = srgbToLinear(r);
  const lg = srgbToLinear(g);
  const lb = srgbToLinear(b);
  const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
  const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb);
  const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);
  return {
    l: 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    a: 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    b: 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  };
}

/** OKLab → sRGB. The result may lie outside 0…1 when the colour can't be shown; see {@link inGamut}. */
export function oklabToRgb({ l, a, b }: Oklab): Rgb {
  const l_ = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m_ = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s_ = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return {
    r: linearToSrgb(4.0767416621 * l_ - 3.3077115913 * m_ + 0.2309699292 * s_),
    g: linearToSrgb(-1.2684380046 * l_ + 2.6097574011 * m_ - 0.3413193965 * s_),
    b: linearToSrgb(-0.0041960863 * l_ - 0.7034186147 * m_ + 1.707614701 * s_),
  };
}

/** OKLab → OKLCH (polar form). Greys get hue 0. */
export function oklabToOklch({ l, a, b }: Oklab): Oklch {
  const c = Math.hypot(a, b);
  if (c < GREY_CHROMA) return { l, c, h: 0 };
  const h = (Math.atan2(b, a) * 180) / Math.PI;
  return { l, c, h: h < 0 ? h + 360 : h };
}

/** OKLCH → OKLab. */
export function oklchToOklab({ l, c, h }: Oklch): Oklab {
  const rad = (h * Math.PI) / 180;
  return { l, a: c * Math.cos(rad), b: c * Math.sin(rad) };
}

/** OKLCH → sRGB without clamping (may be out of gamut). */
export function oklchToRgb(lch: Oklch): Rgb {
  return oklabToRgb(oklchToOklab(lch));
}

/**
 * True when every channel is displayable (0…1, with a tiny rounding slack).
 *
 * @example
 * inGamut(oklchToRgb({ l: 0.7, c: 0.4, h: 150 })); // false: no screen shows that green
 */
export function inGamut({ r, g, b }: Rgb): boolean {
  return [r, g, b].every((v) => v >= -GAMUT_EPSILON && v <= 1 + GAMUT_EPSILON);
}

/**
 * Hex → OKLCH.
 *
 * @example
 * hexToOklch('#ff0000'); // { l: 0.628, c: 0.258, h: 29.2 }
 */
export function hexToOklch(hex: string): Oklch {
  return oklabToOklch(rgbToOklab(parseHex(hex)));
}

/**
 * OKLCH → hex, bringing impossible colours onto the screen by lowering **only chroma** (binary search for the
 * most colourful displayable version with the same lightness and hue). Lightness is clamped to 0…1.
 *
 * @example
 * oklchToHex({ l: 0.7, c: 0.4, h: 150 }); // the most vivid green a screen can show at that lightness
 */
export function oklchToHex({ l, c, h }: Oklch): string {
  const lightness = Math.min(1, Math.max(0, l));
  const wanted = { l: lightness, c: Math.max(0, c), h };
  const direct = oklchToRgb(wanted);
  if (inGamut(direct)) return toHex(direct);
  let low = 0;
  let high = wanted.c;
  for (let i = 0; i < 24; i++) {
    const mid = (low + high) / 2;
    if (inGamut(oklchToRgb({ l: lightness, c: mid, h }))) low = mid;
    else high = mid;
  }
  return toHex(oklchToRgb({ l: lightness, c: low, h }));
}
