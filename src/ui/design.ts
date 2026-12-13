import type { HoverLabelStyle } from '../engine/menus';
// Turning the One-colour controls into a design (I-002 U-06). Pure: the screen calls it on every colour change.

import { TEMPLATES } from '../engine/templates';
import type { Mode } from '../engine/contrast';
import type { ButtonLook } from '../engine/buttons';
import type { Gradient } from '../engine/gradient';
import type { MenuLook } from '../engine/menus';
import { enforcePartReadability } from '../engine/partStyles';
import { schemeFromSeed } from '../engine/scheme';
import { SCHEMA_VERSION, type Theme } from '../engine/theme';

/** What the One-colour panel holds. */
export interface OneColourChoice {
  /** `#rrggbb`, lowercase. */
  seed: string;
  mode: Mode;
}

/** The colour a new design starts from: Spotify's own green, so the first preview looks familiar. */
export const START_CHOICE: OneColourChoice = { seed: '#1db954', mode: 'dark' };

const HEX = /^#[0-9a-f]{6}$/;

/**
 * Reads what the owner typed in the hex field: `1DB954`, `#1db954` and ` #1Db954 ` all give `#1db954`; anything else `null`.
 *
 * @example
 * normaliseHex('1DB954'); // '#1db954'
 */
export function normaliseHex(text: string): string | null {
  const trimmed = text.trim().toLowerCase();
  const hex = trimmed.startsWith('#') ? trimmed : `#${trimmed}`;
  return HEX.test(hex) ? hex : null;
}

/**
 * The design for a colour and a mode. Same choice, same id: Spicetify keeps one colour scheme per design, so applying
 * the same colour twice reuses it. Readability is enforced by the engine; its notes become `adjustments`.
 *
 * @example
 * oneColourDesign({ seed: '#1db954', mode: 'dark' }, '2026-12-11T01:00:00Z').id; // 'one-colour-1db954-da00'
 */
export function oneColourDesign(choice: OneColourChoice, now: string): Theme {
  const scheme = schemeFromSeed(choice.seed, choice.mode);
  const hex = choice.seed.slice(1);
  return {
    schemaVersion: SCHEMA_VERSION,
    id: `one-colour-${hex}-${choice.mode === 'dark' ? 'da00' : 'f100'}`,
    name: `One colour ${choice.seed} (${choice.mode})`,
    source: { kind: 'colour', seed: choice.seed, fill: choice.mode === 'dark' ? 'deep' : 'light' },
    mode: choice.mode,
    colours: scheme.colours,
    parts: {},
    fonts: [],
    icons: {},
    adjustments: scheme.adjustments.map((a) => a.note),
    createdAt: now,
    updatedAt: now,
  };
}

/**
 * A design with the owner's part styles and fonts. Part colours are made readable here (the same engine check the
 * renderer repeats at write time) and the plain-language notes are added to the design's own `adjustments`.
 *
 * @example
 * withParts(design, { 'song-titles': { size: 18 } }, []).parts['song-titles']; // { size: 18 }
 */
export function withParts(design: Theme, parts: Theme['parts'], fonts: Theme['fonts']): Theme {
  const fix = enforcePartReadability(parts, design.colours, design.mode);
  return { ...design, parts: fix.parts, fonts, adjustments: [...design.adjustments, ...fix.notes] };
}

/**
 * The design with this menu look, replacing whatever menu look it carried (a loaded design may already have one). Undefined is
 * Normal: the design then has no `menus` at all, so it renders exactly as designs did before glass menus (ADR-0021).
 *
 * @example
 * withMenus(design, { style: 'frosted', clarity: 0.45, blur: 14 }).menus?.style; // 'frosted'
 */
export function withMenus(design: Theme, menus: MenuLook | undefined): Theme {
  const copy: Theme = { ...design };
  delete copy.menus;
  return menus ? { ...copy, menus } : copy;
}

/**
 * The design with this hover-label look, replacing whatever it carried. Undefined is Spotify's own look (ADR-0026).
 *
 * @example
 * withHoverLabels(design, 'solid').hoverLabels; // 'solid'
 */
export function withHoverLabels(design: Theme, hoverLabels: HoverLabelStyle | undefined): Theme {
  const copy: Theme = { ...design };
  delete copy.hoverLabels;
  return hoverLabels ? { ...copy, hoverLabels } : copy;
}

/**
 * The design with this button look, replacing whatever it carried. Undefined (or nothing glass) means every button stays solid:
 * the design then has no `buttons` at all, so it renders exactly as before glass buttons (ADR-0022).
 *
 * @example
 * withButtons(design, { glass: ['player'], clarity: 0.45, blur: 14 }).buttons?.glass; // ['player']
 */
export function withButtons(design: Theme, buttons: ButtonLook | undefined): Theme {
  const copy: Theme = { ...design };
  delete copy.buttons;
  return buttons && (buttons.glass.length > 0 || (buttons.tinted?.length ?? 0) > 0) ? { ...copy, buttons } : copy;
}

/**
 * The design with this background gradient, replacing whatever it carried. Undefined means a plain background: the design
 * then has no `gradient` at all, so it renders exactly as before gradients (ADR-0024).
 *
 * @example
 * withGradient(design, { colours: ['#130f40', '#c724b1'], angle: 160, dim: 0.35 }).gradient?.angle; // 160
 */
export function withGradient(design: Theme, gradient: Gradient | undefined): Theme {
  const copy: Theme = { ...design };
  delete copy.gradient;
  return gradient ? { ...copy, gradient } : copy;
}

/**
 * What is left of the gradient when the design gets new colours (a new seed colour or photo): a gradient that is still
 * exactly a template's goes with that template's colours; one the owner made or changed stays.
 *
 * @example
 * withoutTemplateGradient(TEMPLATES[8]?.gradient); // undefined
 */
export function withoutTemplateGradient(gradient: Gradient | undefined): Gradient | undefined {
  const asIs = JSON.stringify(gradient);
  return TEMPLATES.some((t) => t.gradient && JSON.stringify(t.gradient) === asIs) ? undefined : gradient;
}
