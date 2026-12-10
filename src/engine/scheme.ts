// One colour → a full, readable scheme (I-002 U-03). The seed gives a hue and a colourfulness; each role gets a
// target lightness and a share of that colourfulness from ROLE_TABLE, then enforceReadability guarantees C1–C5.
// The table started from the prototype the owner approved ("Deep", docs/explanation/visual-design.md §2) and is
// copied into docs/reference/colour-roles.md.

import { hexToOklch, oklchToHex } from './colour';
import { enforceReadability, type Mode, type ReadabilityResult } from './contrast';
import { ROLES, type Colours, type Role } from './roles';

/** How strongly surfaces carry the colour. Deep (default) and Rich are dark; Light is the light-mode fill. */
export type Fill = 'deep' | 'rich' | 'light';

/**
 * One role's recipe.
 * - `l`: target OKLCH lightness, or `'accent'` for the accent's lightness (see {@link accentLightness}) + `lShift`.
 * - `chroma`, `chromaOf`: `'surface'` = share of the seed's chroma capped at 0.2 (tints stay subtle);
 *   `'seed'` = share of the seed's full chroma (accent family); `'fixed'` = this absolute chroma at `hue`.
 */
export interface RoleSpec {
  l: number | 'accent';
  lShift?: number;
  chroma: number;
  chromaOf: 'surface' | 'seed' | 'fixed';
  hue?: number;
}

/** Surface tints never use more chroma than this, however vivid the seed, so backgrounds stay calm. */
const SURFACE_CHROMA_CAP = 0.2;
/** Error red is the same in every theme: errors must look like errors. */
const ERROR_HUE = 25;

const s = (l: number, chroma: number): RoleSpec => ({ l, chroma, chromaOf: 'surface' });
const a = (l: number | 'accent', chroma: number, lShift = 0): RoleSpec => ({ l, lShift, chroma, chromaOf: 'seed' });
const red = (l: number): RoleSpec => ({ l, chroma: 0.19, chromaOf: 'fixed', hue: ERROR_HUE });

/** The role table per fill: [lightness, chroma share]. Exported so the reference doc and tests can check it. */
export const ROLE_TABLE: Record<Fill, Record<Role, RoleSpec>> = {
  deep: {
    text: s(0.97, 0.03),
    subtext: s(0.74, 0.06),
    main: s(0.17, 0.12),
    'main-elevated': s(0.24, 0.14),
    highlight: s(0.28, 0.16),
    'highlight-elevated': s(0.33, 0.18),
    sidebar: s(0.12, 0.1),
    player: s(0.14, 0.1),
    card: s(0.21, 0.12),
    shadow: s(0.05, 0.1),
    'selected-row': a(0.36, 0.5),
    button: a('accent', 1),
    'button-active': a('accent', 1, 0.06),
    'button-disabled': s(0.45, 0.1),
    'tab-active': s(0.28, 0.16),
    notification: a(0.62, 0.7),
    'notification-error': red(0.62),
    misc: a(0.5, 0.15),
  },
  rich: {
    text: s(0.97, 0.05),
    subtext: s(0.8, 0.15),
    main: s(0.26, 0.55),
    'main-elevated': s(0.33, 0.55),
    highlight: s(0.38, 0.6),
    'highlight-elevated': s(0.43, 0.6),
    sidebar: s(0.19, 0.5),
    player: s(0.21, 0.5),
    card: s(0.3, 0.55),
    shadow: s(0.08, 0.4),
    'selected-row': a(0.4, 0.6),
    button: a('accent', 1),
    'button-active': a('accent', 1, 0.06),
    'button-disabled': s(0.5, 0.2),
    'tab-active': s(0.38, 0.6),
    notification: a(0.66, 0.7),
    'notification-error': red(0.64),
    misc: a(0.55, 0.25),
  },
  light: {
    text: s(0.22, 0.08),
    subtext: s(0.45, 0.1),
    main: s(0.96, 0.08),
    'main-elevated': s(0.99, 0.05),
    highlight: s(0.88, 0.16),
    'highlight-elevated': s(0.85, 0.18),
    sidebar: s(0.91, 0.12),
    player: s(0.92, 0.12),
    card: s(0.93, 0.1),
    shadow: s(0.2, 0.1),
    'selected-row': a(0.86, 0.4),
    button: a('accent', 1),
    'button-active': a('accent', 1, -0.06),
    'button-disabled': s(0.62, 0.1),
    'tab-active': s(0.88, 0.16),
    notification: a(0.5, 0.7),
    'notification-error': red(0.52),
    misc: a(0.65, 0.15),
  },
};

/**
 * The accent keeps the seed's own lightness when it already stands out from the surfaces; otherwise it is
 * lifted (dark themes, at least 0.68) or lowered (light themes, at most 0.55). Only lightness moves.
 */
export function accentLightness(seedL: number, mode: Mode): number {
  return mode === 'dark' ? Math.max(seedL, 0.68) : Math.min(seedL, 0.55);
}

/**
 * Builds a complete, readable colour scheme from one colour.
 *
 * @param seed  any hex the colour parser accepts, e.g. `'#1db954'`
 * @param mode  `'dark'` (light text on dark surfaces) or `'light'`
 * @param fill  `'deep'` (default for dark) or `'rich'` for dark themes; `'light'` for light themes (its default)
 * @returns the colours plus any readability adjustments (`unresolved` is always empty: property-tested)
 * @example
 * schemeFromSeed('#1db954', 'dark').colours.button; // '#1db954'
 */
export function schemeFromSeed(
  seed: string,
  mode: Mode,
  fill: Fill = mode === 'dark' ? 'deep' : 'light',
): ReadabilityResult {
  return schemeFromColours({ accent: seed, surface: seed }, mode, fill);
}

/**
 * Builds a scheme from two colours: `surface` tints the backgrounds and text (its hue and a capped share of its
 * colourfulness), `accent` gives the button family. A photo uses its dominant colour as `surface` and its most vivid
 * one as `accent` (extract.ts). With the same colour for both this is exactly {@link schemeFromSeed}.
 *
 * @example
 * schemeFromColours({ accent: '#ff7a1a', surface: '#101828' }, 'dark').colours.button; // '#ff7a1a'
 */
export function schemeFromColours(
  { accent, surface }: { accent: string; surface: string },
  mode: Mode,
  fill: Fill = mode === 'dark' ? 'deep' : 'light',
): ReadabilityResult {
  if (mode === 'dark' && fill === 'light')
    throw new RangeError('The "light" fill is for light themes; use "deep" or "rich".');
  if (mode === 'light' && fill !== 'light')
    throw new RangeError(`The "${fill}" fill is for dark themes; light themes use "light".`);

  const acc = hexToOklch(accent);
  const surf = hexToOklch(surface);
  const accentL = accentLightness(acc.l, mode);
  const table = ROLE_TABLE[fill];

  const colourFor = (spec: RoleSpec): string => {
    const l = (spec.l === 'accent' ? accentL : spec.l) + (spec.lShift ?? 0);
    if (spec.chromaOf === 'fixed') return oklchToHex({ l, c: spec.chroma, h: spec.hue ?? acc.h });
    if (spec.chromaOf === 'surface')
      return oklchToHex({ l, c: spec.chroma * Math.min(surf.c, SURFACE_CHROMA_CAP), h: surf.h });
    return oklchToHex({ l, c: spec.chroma * acc.c, h: acc.h });
  };

  const colours = Object.fromEntries(ROLES.map((role) => [role, colourFor(table[role])])) as Colours;
  return enforceReadability(colours, mode);
}
