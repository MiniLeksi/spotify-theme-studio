// How the Spotify look-alike draws glass buttons (I-016): the same numbers as the generated CSS (engine/buttons.ts), including
// the readability rule, so the owner sees what Spotify will show.

import type { CSSProperties } from 'react';
import { buttonStyleOf, type ButtonGroup, type ButtonLook } from '../engine/buttons';
import { parseHex } from '../engine/colour';
import { labelOn } from '../engine/contrast';
import { readableClarity } from '../engine/menus';
import type { Colours } from '../engine/roles';
import { mixColours } from '../engine/wallpaper';

const rgb = (hex: string): string => {
  const { r, g, b } = parseHex(hex);
  return `${String(Math.round(r * 255))}, ${String(Math.round(g * 255))}, ${String(Math.round(b * 255))}`;
};

/**
 * The look-alike's style for one button of a group, or `undefined` when the group is solid. `play` is the play/pause button,
 * which keeps the accent colour.
 *
 * @example
 * buttonPreviewStyle(colours, { glass: ['player'], clarity: 0.45, blur: 14 }, 'player')?.backdropFilter; // 'blur(14px)'
 */
export function buttonPreviewStyle(
  colours: Colours,
  look: ButtonLook | undefined,
  group: ButtonGroup,
  play = false,
): CSSProperties | undefined {
  const kind = buttonStyleOf(look, group);
  if (!look || kind === 'solid') return undefined;
  const clarity = play
    ? look.clarity
    : readableClarity(colours, {
        style: kind === 'glass' ? 'frosted' : 'tinted',
        clarity: look.clarity,
        blur: look.blur,
      });
  const opacity = Math.round((1 - clarity) * 100) / 100;
  const style: CSSProperties = {
    backgroundColor: `rgba(${rgb(colours[play ? 'button' : 'main-elevated'])}, ${String(opacity)})`,
    boxShadow: `inset 0 0 0 1px rgba(${rgb(colours.text)}, 0.2), inset 0 1px 0 rgba(${rgb(colours.text)}, 0.25), 0 4px 14px rgba(0, 0, 0, 0.3)`,
  };
  if (play) style.color = labelOn(mixColours(colours.player, colours.button, opacity));
  if (kind === 'tinted' && !play) {
    const tint = `rgba(${rgb(colours.button)}, 0.18)`;
    style.backgroundImage = `linear-gradient(${tint}, ${tint})`;
  }
  if (kind === 'glass' && look.blur > 0) {
    style.backdropFilter = `blur(${String(look.blur)}px)`;
    style.WebkitBackdropFilter = `blur(${String(look.blur)}px)`;
  }
  return style;
}
