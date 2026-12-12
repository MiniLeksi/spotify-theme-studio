// How the Spotify look-alike draws the glass menu (I-013): the same numbers as the generated CSS (engine/menus.ts), including the
// readability rule, so the owner sees what Spotify will show.

import type { CSSProperties } from 'react';
import { parseHex } from '../engine/colour';
import { labelTextOn, MENU_DEFAULTS, readableClarity, type HoverLabelStyle, type MenuLook } from '../engine/menus';
import type { Colours } from '../engine/roles';

const rgb = (hex: string): string => {
  const { r, g, b } = parseHex(hex);
  return `${String(Math.round(r * 255))}, ${String(Math.round(g * 255))}, ${String(Math.round(b * 255))}`;
};

/**
 * The look-alike menu's glass style, or `undefined` for Normal (the menu is drawn as before).
 *
 * @example
 * menuPreviewStyle(colours, { style: 'frosted', clarity: 0.45, blur: 14 })?.backdropFilter; // 'blur(14px)'
 */
export function menuPreviewStyle(colours: Colours, look: MenuLook | undefined): CSSProperties | undefined {
  if (!look || look.style === 'normal') return undefined;
  const opacity = Math.round((1 - readableClarity(colours, look)) * 100) / 100;
  const style: CSSProperties = { backgroundColor: `rgba(${rgb(colours['main-elevated'])}, ${String(opacity)})` };
  if (look.style === 'tinted') {
    const tint = `rgba(${rgb(colours.button)}, 0.18)`;
    style.backgroundImage = `linear-gradient(${tint}, ${tint})`;
  } else if (look.blur > 0) {
    style.backdropFilter = `blur(${String(look.blur)}px)`;
    style.WebkitBackdropFilter = `blur(${String(look.blur)}px)`;
  }
  return style;
}

/**
 * The look-alike's sample hover label (ADR-0026), matching the generated CSS.
 *
 * @example
 * hoverLabelPreviewStyle(colours, 'solid').backgroundColor; // the accent colour
 */
export function hoverLabelPreviewStyle(colours: Colours, style: HoverLabelStyle): CSSProperties {
  if (style === 'solid') return { backgroundColor: colours.button, color: labelTextOn(colours.button) };
  return { ...menuPreviewStyle(colours, { style: 'frosted', ...MENU_DEFAULTS.frosted }), color: colours.text };
}
