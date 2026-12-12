// The background gradient of a design (ADR-0024): colours that fade into each other behind Spotify's see-through panels.
// It behaves like the photo wallpaper with a generated picture, so the same readability model (rule C6, wallpaper.ts)
// decides how much the theme's frame colour has to cover it.

import { smallestPassing } from './search';
import type { Colours } from './roles';
import { checkWallpaperReadability, mixColours } from './wallpaper';

/** A design's background gradient. */
export interface Gradient {
  /** 2–4 colours `#rrggbb`, from the start of the fade to its end. */
  colours: string[];
  /** The direction in CSS degrees, 0–360: 90 = left to right, 180 = top to bottom. */
  angle: number;
  /** 0–0.9: how much the theme's frame colour covers the gradient (0 = the colours at full strength). */
  dim: number;
}

export const GRADIENT_MIN_COLOURS = 2;
export const GRADIENT_MAX_COLOURS = 4;
export const GRADIENT_DIM_MAX = 0.9;
/** A new gradient: a diagonal fade, a little calmed. */
export const GRADIENT_DEFAULTS = { angle: 160, dim: 0.35 } as const;

/** Blends checked between two neighbouring colours; enough to catch the dip a fade can have in brightness. */
const STEPS = 8;

/**
 * The CSS value that paints the gradient.
 *
 * @example
 * gradientCss(['#130f40', '#c724b1'], 160); // 'linear-gradient(160deg, #130f40, #c724b1)'
 */
export function gradientCss(colours: readonly string[], angle: number): string {
  return `linear-gradient(${String(angle)}deg, ${colours.join(', ')})`;
}

/**
 * The colours a gradient shows: each chosen one and blends between neighbours, for the readability check.
 *
 * @example
 * gradientSamples(['#000000', '#ffffff']).length; // 9
 */
export function gradientSamples(colours: readonly string[]): string[] {
  const out = colours.slice(0, 1);
  for (let i = 1; i < colours.length; i++) {
    const from = colours[i - 1] as string;
    const to = colours[i] as string;
    for (let step = 1; step <= STEPS; step++) out.push(mixColours(from, to, step / STEPS));
  }
  return out;
}

/**
 * How much the frame colour really covers the gradient: the owner's `dim`, or just enough more for text to stay
 * readable (≥ 7:1, secondary ≥ 4.5:1) over every colour of the fade. At full cover the background is the theme's own
 * frame colour, which is readable by construction, so there is always an answer.
 *
 * @example
 * readableDim(theme.colours, { colours: ['#ffffff', '#ff7ee3'], angle: 160, dim: 0 }); // e.g. 0.62
 */
export function readableDim(colours: Colours, gradient: Gradient): number {
  const samples = gradientSamples(gradient.colours);
  const readable = (percent: number) =>
    checkWallpaperReadability(colours, { blur: 0, dim: percent / 100, filter: 'original', grain: 0 }, samples)
      .length === 0;
  return smallestPassing(Math.round(gradient.dim * 100), 100, readable) / 100;
}
