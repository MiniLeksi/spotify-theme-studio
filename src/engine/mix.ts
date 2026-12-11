// Mix and match (I-003 U-04): take a template whole or in layers, copy one part's style from a template, switch a part off.
// All pure: they return a new design and never change their inputs. Part colours are re-checked against the resulting
// colours (`enforcePartReadability`), so a mix can never leave unreadable text.

import type { PartId } from './parts';
import { enforcePartReadability } from './partStyles';
import type { Theme } from './theme';

/** Which part of a template to take. */
export type TemplateLayer = 'all' | 'colours' | 'fonts-and-shapes' | 'icons';

/** Re-checks the part colours against the design's colours and records the plain-language notes. */
function settled(design: Theme): Theme {
  const fix = enforcePartReadability(design.parts, design.colours, design.mode);
  return { ...design, parts: fix.parts, adjustments: [...design.adjustments, ...fix.notes] };
}

/**
 * Applies a template to a design, whole or one layer at a time. The design keeps its own id and name.
 * `colours` = colours and mode · `fonts-and-shapes` = part styles and fonts · `icons` = replaced icons · `all` = everything
 * (the design then remembers the template as its source).
 *
 * @example
 * applyTemplateLayer(design, sakura, 'colours').colours; // sakura.colours
 */
export function applyTemplateLayer(design: Theme, template: Theme, layer: TemplateLayer): Theme {
  const now = design.updatedAt;
  switch (layer) {
    case 'colours':
      return settled({ ...design, colours: template.colours, mode: template.mode, adjustments: template.adjustments });
    case 'fonts-and-shapes':
      return settled({ ...design, parts: structuredClone(template.parts), fonts: structuredClone(template.fonts) });
    case 'icons':
      return { ...design, icons: structuredClone(template.icons) };
    case 'all':
      return settled({
        ...structuredClone(template),
        builtIn: undefined,
        id: design.id,
        name: design.name,
        createdAt: design.createdAt,
        updatedAt: now,
      });
  }
}

/**
 * Copies one part's style from `from` into `to`, remembering the template in `from` and bringing along the font it uses.
 * A part that `from` leaves unstyled clears the part in `to`.
 *
 * @example
 * copyPartStyle(design, sakura, 'big-headings').parts['big-headings']?.from; // sakura.id
 */
export function copyPartStyle(to: Theme, from: Theme, part: PartId): Theme {
  const style = from.parts[part];
  const others = Object.fromEntries(Object.entries(to.parts).filter(([id]) => id !== part)) as Theme['parts'];
  if (style === undefined) return { ...to, parts: others };
  const parts: Theme['parts'] = { ...others, [part]: { ...structuredClone(style), from: from.id } };
  const fonts = [...to.fonts];
  const wanted = style.font === undefined ? undefined : from.fonts.find((f) => f.id === style.font);
  if (wanted !== undefined && !fonts.some((f) => f.id === wanted.id)) fonts.push(structuredClone(wanted));
  return settled({ ...to, parts, fonts });
}

/**
 * Switches a part off: the design adds no styling there (Spotify's own font, size and shape; colours still follow the roles).
 *
 * @example
 * switchOffPart(design, 'song-titles').parts['song-titles']; // { off: true }
 */
export function switchOffPart(design: Theme, part: PartId): Theme {
  return { ...design, parts: { ...design.parts, [part]: { off: true } } };
}
