// How one part's style looks in the look-alike preview (I-006 U-03). The real selectors only exist in Spotify, so the
// preview draws each marked element from the same `PartStyle` the renderer turns into CSS, limited by the same catalogue.

import type { CSSProperties } from 'react';
import { parseHex } from '../engine/colour';
import { labelOn } from '../engine/contrast';
import { cssFontName } from '../engine/fonts';
import { PART_CATALOGUE, type PartId, type PartProperty } from '../engine/parts';
import type { FontRef, PartStyle } from '../engine/theme';

/** The preview is a scaled-down Spotify: sizes in px are shrunk by this factor so 16 px text looks right in it. */
export const PREVIEW_SCALE = 0.8;

const px = (n: number) => `${String(n)}px`;

function rgba(hex: string, opacity: number): string {
  const { r, g, b } = parseHex(hex);
  return `rgba(${[r, g, b].map((v) => String(Math.round(v * 255))).join(', ')}, ${String(opacity)})`;
}

/**
 * The inline style for a preview element standing for `id`. Only what the catalogue allows is drawn; unset or switched-off
 * styles draw nothing (the preview then shows the theme's normal look).
 *
 * @example
 * previewStyle('song-titles', { size: 20 }, []).fontSize; // '16px'
 */
export function previewStyle(id: PartId, style: PartStyle | undefined, fonts: readonly FontRef[]): CSSProperties {
  if (!style || style.off === true) return {};
  const spec = PART_CATALOGUE[id];
  const allowed = (p: PartProperty) => spec.allows.includes(p);
  const out: CSSProperties = {};
  const family = fonts.find((f) => f.id === style.font)?.family;
  if (allowed('font') && family !== undefined) out.fontFamily = `${cssFontName(family)}, sans-serif`;
  if (allowed('size') && style.size !== undefined) out.fontSize = px(style.size * PREVIEW_SCALE);
  if (allowed('weight') && style.weight !== undefined) out.fontWeight = style.weight;
  if (allowed('colour') && style.colour !== undefined) {
    if (spec.kind === 'surface') out.backgroundColor = style.colour;
    else if (spec.kind === 'button') {
      out.backgroundColor = style.colour;
      out.color = labelOn(style.colour);
    } else out.color = style.colour;
  }
  if (allowed('radius') && style.radius !== undefined) out.borderRadius = px(style.radius);
  if (allowed('spacing') && style.spacing !== undefined) out.padding = px(style.spacing);
  if (allowed('border') && style.border) {
    out.border = `${px(style.border.width)} ${style.border.style} ${style.border.colour}`;
  }
  const effects = [
    ...(allowed('shadow') && style.shadow
      ? [
          {
            x: style.shadow.x,
            y: style.shadow.y,
            blur: style.shadow.blur,
            colour: rgba(style.shadow.colour, style.shadow.opacity),
          },
        ]
      : []),
    ...(allowed('glow') && style.glow
      ? [{ x: 0, y: 0, blur: style.glow.blur, colour: rgba(style.glow.colour, style.glow.opacity) }]
      : []),
  ];
  if (effects.length > 0) {
    const shadows = effects.map((e) => `${px(e.x)} ${px(e.y)} ${px(e.blur)} ${e.colour}`);
    if (spec.kind === 'text') out.textShadow = shadows.join(', ');
    else if (spec.kind === 'icon')
      out.filter = effects.map((e) => `drop-shadow(${px(e.x)} ${px(e.y)} ${px(e.blur)} ${e.colour})`).join(' ');
    else out.boxShadow = shadows.join(', ');
  }
  return out;
}
