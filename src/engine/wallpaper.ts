// The photo wallpaper (I-004 U-02): the CSS for the owner's six looks (visual-design.md §3) and rule C6, which keeps
// text readable over the photo (docs/reference/readability-rules.md).
//
// Layers, bottom to top, exactly as render.ts draws them (the spike's proven mechanism, spike-findings finding 5):
//   1. the photo on <body>; Faded adds a dark vignette layer, Duotone a theme-colour layer blended as "color"
//   2. the window frame's backdrop-filter: blur + the look's filter functions, over everything on <body>
//   3. the frame's own colour: `sidebar` at alpha `dim` (the "darken" slider), then grey film-grain noise at alpha `grain × 0.2`
//   4. panels over the frame: `main` at 0.35, `player` at 0.5; hover rows: `highlight` at 0.6 over the main panel
// C6 models these layers on each colour extracted from the photo and checks text and secondary text against every one.
//
// Why checking a few colours is enough: text in a dark theme can only reach 7:1 against *darker* backgrounds (and in a
// light theme against lighter ones), so readability is monotonic in the background's lightness. Checking the extremes
// (each photo colour, grain at full black and full white, vignette at none and full) covers everything in between.
// [inferred] Browsers apply CSS filter functions in sRGB here; to be confirmed on real Spotify at the M1 check.

import { hexToOklch, oklchToHex, parseHex, toHex, type Rgb } from './colour';
import { contrastRatio, type Mode } from './contrast';
import { ROLE_LABELS, type Colours, type Role } from './roles';
import type { WallpaperFilter } from './theme';

/** The look settings of a wallpaper (the theme file's `wallpaper` without `enabled` and `image`). */
export interface WallpaperLook {
  /** px, 0–64 */
  blur: number;
  /** 0–0.9: how much the frame colour covers the photo */
  dim: number;
  filter: WallpaperFilter;
  /** 0–1: film-grain noise opacity */
  grain: number;
}

/** The owner's picks (visual-design.md §3): medium blur, medium darken, no filter. */
export const WALLPAPER_DEFAULTS: WallpaperLook = { blur: 16, dim: 0.55, filter: 'original', grain: 0 };

/** How much the panels cover the frame below them (render.ts uses the same numbers). */
export const PANEL_ALPHA = { main: 0.35, player: 0.5, highlight: 0.6 } as const;
/**
 * Film grain is opaque grey noise drawn at `grain × GRAIN_MAX_ALPHA`. Capped so even full grain, modelled as pure black or
 * white, can be made readable: it sits above the darken layer, so darkening alone cannot cancel it.
 */
export const GRAIN_MAX_ALPHA = 0.2;
/** How dark the Faded look's vignette gets at the corners. */
export const VIGNETTE_ALPHA = 0.45;
/** The darken slider's maximum; C6 never pushes past it (theme-file-format.md). */
const MAX_DIM = 0.9;

type FilterStep = { fn: 'grayscale' | 'contrast' | 'saturate' | 'brightness' | 'sepia'; amount: number };

/** Each look as CSS filter functions, in order. Duotone's colour comes from a blended layer, not a filter. */
const LOOKS: Record<WallpaperFilter, FilterStep[]> = {
  original: [],
  'black-and-white': [
    { fn: 'grayscale', amount: 1 },
    { fn: 'contrast', amount: 1.1 },
  ],
  duotone: [{ fn: 'contrast', amount: 1.2 }],
  vivid: [
    { fn: 'saturate', amount: 1.7 },
    { fn: 'contrast', amount: 1.1 },
  ],
  faded: [
    { fn: 'saturate', amount: 0.6 },
    { fn: 'brightness', amount: 1.1 },
    { fn: 'sepia', amount: 0.2 },
  ],
};

/**
 * The `backdrop-filter` value for a look: blur first, then the look's functions, in one list (a separate list would
 * replace the blur: the prototype bug of I-002 U-09).
 *
 * @example
 * photoFilterCss('vivid', 16); // 'blur(16px) saturate(1.7) contrast(1.1)'
 */
export function photoFilterCss(filter: WallpaperFilter, blur: number): string {
  const parts = [
    ...(blur > 0 ? [`blur(${String(blur)}px)`] : []),
    ...LOOKS[filter].map((s) => `${s.fn}(${String(s.amount)})`),
  ];
  return parts.length > 0 ? parts.join(' ') : 'none';
}

/**
 * Mixes `top` at `alpha` over `bottom`, channel by channel in sRGB, as the browser composites a translucent colour.
 *
 * @example
 * mixColours('#ffffff', '#000000', 0.5); // '#808080'
 */
export function mixColours(bottom: string, top: string, alpha: number): string {
  const b = parseHex(bottom);
  const t = parseHex(top);
  const mix = (x: number, y: number) => y * alpha + x * (1 - alpha);
  return toHex({ r: mix(b.r, t.r), g: mix(b.g, t.g), b: mix(b.b, t.b) });
}

const clamp = (v: number) => Math.min(1, Math.max(0, v));
type Matrix = readonly [number, number, number, number, number, number, number, number, number];
const applyMatrix = ({ r, g, b }: Rgb, m: Matrix): Rgb => ({
  r: clamp(m[0] * r + m[1] * g + m[2] * b),
  g: clamp(m[3] * r + m[4] * g + m[5] * b),
  b: clamp(m[6] * r + m[7] * g + m[8] * b),
});

/** One CSS filter function on a colour, with the matrices of the Filter Effects spec. */
function applyStep(c: Rgb, { fn, amount: a }: FilterStep): Rgb {
  switch (fn) {
    case 'contrast':
    case 'brightness': {
      const f = (v: number) => clamp(fn === 'contrast' ? v * a + 0.5 - 0.5 * a : v * a);
      return { r: f(c.r), g: f(c.g), b: f(c.b) };
    }
    case 'grayscale': {
      const k = 1 - a;
      return applyMatrix(c, [
        0.2126 + 0.7874 * k,
        0.7152 - 0.7152 * k,
        0.0722 - 0.0722 * k,
        0.2126 - 0.2126 * k,
        0.7152 + 0.2848 * k,
        0.0722 - 0.0722 * k,
        0.2126 - 0.2126 * k,
        0.7152 - 0.7152 * k,
        0.0722 + 0.9278 * k,
      ]);
    }
    case 'saturate':
      return applyMatrix(c, [
        0.213 + 0.787 * a,
        0.715 - 0.715 * a,
        0.072 - 0.072 * a,
        0.213 - 0.213 * a,
        0.715 + 0.285 * a,
        0.072 - 0.072 * a,
        0.213 - 0.213 * a,
        0.715 - 0.715 * a,
        0.072 + 0.928 * a,
      ]);
    case 'sepia': {
      const k = 1 - a;
      return applyMatrix(c, [
        0.393 + 0.607 * k,
        0.769 - 0.769 * k,
        0.189 - 0.189 * k,
        0.349 - 0.349 * k,
        0.686 + 0.314 * k,
        0.168 - 0.168 * k,
        0.272 - 0.272 * k,
        0.534 - 0.534 * k,
        0.131 + 0.869 * k,
      ]);
    }
  }
}

/** The "color" blend mode (Compositing spec): hue and saturation of `source`, lightness of `backdrop`. */
function colorBlend(backdrop: Rgb, source: Rgb): Rgb {
  const lum = (c: Rgb) => 0.3 * c.r + 0.59 * c.g + 0.11 * c.b;
  const l = lum(backdrop);
  const d = l - lum(source);
  const c = { r: source.r + d, g: source.g + d, b: source.b + d };
  const n = Math.min(c.r, c.g, c.b);
  const x = Math.max(c.r, c.g, c.b);
  const clip = (v: number) => {
    let out = v;
    if (n < 0) out = l + ((out - l) * l) / (l - n);
    if (x > 1) out = l + ((out - l) * (1 - l)) / (x - l);
    return out;
  };
  return { r: clip(c.r), g: clip(c.g), b: clip(c.b) };
}

/**
 * The colour a photo colour shows as after a look (without blur, vignette or grain).
 *
 * @param accent the theme's `button` colour (Duotone's colour)
 * @example
 * filteredPhotoColour('#ff0000', 'black-and-white', '#1db954'); // '#2f2f2f'
 */
export function filteredPhotoColour(hex: string, filter: WallpaperFilter, accent: string): string {
  let c = parseHex(hex);
  if (filter === 'duotone') c = colorBlend(c, parseHex(accent));
  for (const step of LOOKS[filter]) c = applyStep(c, step);
  return toHex(c);
}

/** Text that failed rule C6: which text, over which layer, against what. */
export interface WallpaperFailure {
  rule: 'C6';
  foreground: 'text' | 'subtext';
  layer: 'frame' | 'main' | 'player' | 'highlight';
  background: string;
  ratio: number;
  minimum: number;
}

const TEXT_MINIMUMS = [
  ['text', 7],
  ['subtext', 4.5],
] as const;

/** Every background text can sit on over the photo, per layer (see the layer list at the top). */
function backgrounds(colours: Colours, look: WallpaperLook, photo: readonly string[]) {
  const out: { layer: WallpaperFailure['layer']; hex: string }[] = [];
  for (const p of photo) {
    const vignettes = look.filter === 'faded' ? [p, mixColours(p, '#000000', VIGNETTE_ALPHA)] : [p];
    for (const v of vignettes) {
      const frame = mixColours(filteredPhotoColour(v, look.filter, colours.button), colours.sidebar, look.dim);
      const grains =
        look.grain > 0
          ? [
              mixColours(frame, '#000000', look.grain * GRAIN_MAX_ALPHA),
              mixColours(frame, '#ffffff', look.grain * GRAIN_MAX_ALPHA),
            ]
          : [frame];
      for (const g of grains) {
        const main = mixColours(g, colours.main, PANEL_ALPHA.main);
        out.push(
          { layer: 'frame', hex: g },
          { layer: 'main', hex: main },
          { layer: 'player', hex: mixColours(g, colours.player, PANEL_ALPHA.player) },
          { layer: 'highlight', hex: mixColours(main, colours.highlight, PANEL_ALPHA.highlight) },
        );
      }
    }
  }
  return out;
}

/** Every C6 failure, lazily, frame layer first (so a caller that only needs to know "any?" stops at the first). */
function* failuresOf(colours: Colours, look: WallpaperLook, photo: readonly string[]): Generator<WallpaperFailure> {
  for (const { layer, hex } of backgrounds(colours, look, photo)) {
    for (const [foreground, minimum] of TEXT_MINIMUMS) {
      const ratio = contrastRatio(colours[foreground], hex);
      if (ratio < minimum) yield { rule: 'C6', foreground, layer, background: hex, ratio, minimum };
    }
  }
}

/**
 * Rule C6: main text ≥ 7:1 and secondary text ≥ 4.5:1 over the photo, on every layer, for every photo colour.
 *
 * @param photo colours extracted from the photo (`extractPalette(...).map(s => s.hex)`)
 * @returns the failures (each text/layer/background once), frame layer first; `[]` when readable
 * @example
 * checkWallpaperReadability(theme.colours, theme.wallpaper, swatches.map((s) => s.hex));
 */
export function checkWallpaperReadability(
  colours: Colours,
  look: WallpaperLook,
  photo: readonly string[],
): WallpaperFailure[] {
  const unique = new Map<string, WallpaperFailure>();
  for (const f of failuresOf(colours, look, photo)) unique.set(`${f.foreground}|${f.layer}|${f.background}`, f);
  return [...unique.values()];
}

/** The result of {@link enforceWallpaperReadability}. */
export interface WallpaperFix {
  dim: number;
  colours: Colours;
  /** Plain-language notes for `theme.adjustments`. */
  notes: string[];
  unresolved: WallpaperFailure[];
}

/**
 * The smallest whole number in [low, high] for which `ok` holds, or `high` if none does. Binary search: `ok` gets more
 * likely as the number grows (more darkening, or text further from the background), so ~7 checks replace up to 100.
 * The answer always satisfies `ok` when `high` does; it is the smallest one when `ok` is monotonic.
 */
function smallestPassing(low: number, high: number, ok: (n: number) => boolean): number {
  if (!ok(high)) return high;
  let lo = low;
  let hi = high;
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2);
    if (ok(mid)) hi = mid;
    else lo = mid + 1;
  }
  return hi;
}

/**
 * Makes a wallpaper readable: first darkens it (never past 90 %, never below the owner's own setting), then, if that
 * is not enough, moves main or secondary text lighter (dark themes) or darker (light themes). Only lightness moves.
 *
 * @example
 * const fix = enforceWallpaperReadability(colours, 'dark', { ...look, dim: 0 }, ['#ffffff']);
 * fix.dim;   // e.g. 0.37
 * fix.notes; // ['The wallpaper was darkened to 37 % so text stays readable over the photo.']
 */
export function enforceWallpaperReadability(
  colours: Colours,
  mode: Mode,
  look: WallpaperLook,
  photo: readonly string[],
): WallpaperFix {
  const notes: string[] = [];
  const readable = (c: Colours, dim: number, role?: 'text' | 'subtext') => {
    for (const f of failuresOf(c, { ...look, dim }, photo))
      if (role === undefined || f.foreground === role) return false;
    return true;
  };

  // Whole percents, so the slider shows exactly the value that was checked.
  const ownPercent = Math.round(look.dim * 100);
  const percent = smallestPassing(ownPercent, Math.max(ownPercent, MAX_DIM * 100), (p) => readable(colours, p / 100));
  const dim = percent / 100;
  if (percent > ownPercent) {
    notes.push(`The wallpaper was darkened to ${String(percent)} % so text stays readable over the photo.`);
  }

  const fixed = { ...colours };
  const lighter = mode === 'dark';
  for (const role of ['text', 'subtext'] as const satisfies readonly Role[]) {
    if (readable(fixed, dim, role)) continue;
    const start = hexToOklch(fixed[role]);
    // Lightness in hundredths, counted away from the start in the mode's direction (lighter text in dark themes).
    const room = Math.round((lighter ? 1 - start.l : start.l) * 100);
    const at = (steps: number) => oklchToHex({ ...start, l: clamp(start.l + (lighter ? steps : -steps) / 100) });
    const steps = smallestPassing(1, Math.max(1, room), (n) => readable({ ...fixed, [role]: at(n) }, dim, role));
    const before = fixed[role];
    fixed[role] = at(steps);
    // Text already at pure white (or black) cannot move further: no note for a change that did not happen.
    if (fixed[role] !== before)
      notes.push(`${ROLE_LABELS[role]} made ${lighter ? 'lighter' : 'darker'} so it reads clearly over the photo.`);
  }
  return { dim, colours: fixed, notes, unresolved: checkWallpaperReadability(fixed, { ...look, dim }, photo) };
}
