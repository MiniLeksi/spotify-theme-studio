// Glass and tinted buttons (I-016, ADR-0022, ADR-0027): the owner picks, per group of Spotify's buttons, Solid (as Spotify
// draws them), Glass (a see-through fill over a blurred backdrop with a light rim) or Tinted (the same fill washed with the
// accent colour, like the tinted menus, and never blurred). Three groups: the top bar (Home and the search box), the
// library (+ Create and the filter pills) and the player (play/pause, skip, shuffle, repeat). Selectors were read from
// Spotify 1.3.13's own interface code (2026-12-12): the class names are recorded ones (ADR-0018).
//
// Readability (ADR-0005): words on a glass button sit on the same see-through menu colour as glass menus, so the same rule
// (C7, readableClarity) keeps them readable; the play button keeps the accent colour and gets whichever of black or white
// reads better on what actually shows.

import { labelOn } from './contrast';
import { MENU_BLUR_MAX, MENU_CLARITY_MAX, readableClarity } from './menus';
import type { Colours } from './roles';
import { mixColours } from './wallpaper';

/** The groups of buttons the owner can turn into glass. */
export const BUTTON_GROUPS = ['top-bar', 'library', 'player'] as const;
export type ButtonGroup = (typeof BUTTON_GROUPS)[number];

/** A design's button look (the theme file's optional `buttons`, ADR-0022). */
export interface ButtonLook {
  /** The groups drawn as glass. */
  glass: ButtonGroup[];
  /** The groups drawn tinted; absent means none. A group is never both glass and tinted; one in neither list is solid. */
  tinted?: ButtonGroup[];
  /** 0–0.85: how see-through the glass and tinted buttons are. */
  clarity: number;
  /** px, 0–40: how blurred what is behind a glass button looks. */
  blur: number;
}

/** What one group of buttons can be. */
export const BUTTON_STYLES = ['solid', 'glass', 'tinted'] as const;
export type ButtonStyle = (typeof BUTTON_STYLES)[number];

/**
 * How a design draws one group.
 *
 * @example
 * buttonStyleOf({ glass: ['player'], clarity: 0.45, blur: 14 }, 'library'); // 'solid'
 */
export function buttonStyleOf(look: ButtonLook | undefined, group: ButtonGroup): ButtonStyle {
  if (look?.glass.includes(group)) return 'glass';
  return look?.tinted?.includes(group) ? 'tinted' : 'solid';
}

/** The first strengths when the owner turns a group into glass. */
export const BUTTON_DEFAULTS = { clarity: 0.45, blur: 14 } as const;

const PLAY = '.Root__now-playing-bar [data-testid="control-button-playpause"]';
// Spotify's filter pills (xpui-modules.js): data-encore-id="chip". An older form paints a span inside the pill, a newer
// one paints the pill itself. The chosen filter gets its own accent glass below.
const CHIP = '.main-yourLibraryX-filterArea [data-encore-id="chip"]:not([aria-checked="true"])';
// "+ Create" is the library header's one plain (non-Encore) button besides the "Your Library" title, which slides its
// icon in on hover and must not get a bubble (owner, 2026-12-12).
const CREATE =
  '.main-yourLibraryX-header button[type="button"]:not([data-encore-id]):not(.main-yourLibraryX-collapseButton button)';
const controls = (names: string[]): string[] =>
  names.map((n) => `.Root__now-playing-bar [data-testid="control-button-${n}"]`);

/** The chosen filter pill, in both forms. */
const CHOSEN = '.main-yourLibraryX-filterArea [data-encore-id="chip"][aria-checked="true"]';
/** The ✕ that clears the filters. */
const CLEAR = '.main-yourLibraryX-filterArea [data-encore-id="chipClear"]';
/** The chosen pill's accent glass is never clearer than this, so it still stands out from the others. */
const CHOSEN_MIN_OPACITY = 0.7;

/**
 * The Spotify elements each group covers.
 *
 * @example
 * GLASS_BUTTONS['top-bar'][1]; // '.main-globalNav-searchInputContainer .main-topBar-searchBar'
 */
export const GLASS_BUTTONS: Record<ButtonGroup, readonly string[]> = {
  'top-bar': [
    '.Root__globalNav .main-globalNav-navLink',
    '.main-globalNav-searchInputContainer .main-topBar-searchBar',
  ],
  library: [CREATE, CLEAR, `${CHIP}:not([class*="legacy-chip"])`, `${CHIP} > [class*="chip__inner"]`],
  player: [PLAY, ...controls(['skip-back', 'skip-forward', 'shuffle', 'repeat', 'seek-back-15', 'seek-forward-15'])],
};

const rim =
  'box-shadow: inset 0 0 0 1px rgba(var(--spice-rgb-text), 0.2), inset 0 1px 0 rgba(var(--spice-rgb-text), 0.25), 0 4px 14px rgba(0, 0, 0, 0.3) !important;';

function glassRule(selectors: readonly string[], fill: string, blur: number, extra = ''): string {
  const blurred =
    blur > 0
      ? `\n  -webkit-backdrop-filter: blur(${String(blur)}px);\n  backdrop-filter: blur(${String(blur)}px);`
      : '';
  return `${selectors.join(',\n')} {
  background-color: ${fill} !important;
  ${rim}${blurred}${extra}
}
`;
}

const TINT =
  '\n  background-image: linear-gradient(rgba(var(--spice-rgb-button), 0.18), rgba(var(--spice-rgb-button), 0.18)) !important;';

/**
 * The `user.css` section for the glass and tinted buttons (section 7c); empty when every group is solid, so a design without
 * the setting renders exactly as before.
 *
 * @example
 * renderButtonCss(colours, { glass: ['player'], clarity: 0.45, blur: 14 }); // '/* 7c. Glass buttons … *\/ …'
 */
export function renderButtonCss(colours: Colours, look: ButtonLook): string {
  const glass = BUTTON_GROUPS.filter((g) => buttonStyleOf(look, g) === 'glass');
  const tinted = BUTTON_GROUPS.filter((g) => buttonStyleOf(look, g) === 'tinted');
  if (glass.length === 0 && tinted.length === 0) return '';
  const asked = Math.min(MENU_CLARITY_MAX, Math.max(0, look.clarity));
  const glassBlur = Math.min(MENU_BLUR_MAX, Math.max(0, look.blur));
  const surfaceFor = (style: 'frosted' | 'tinted'): string => {
    const clarity = readableClarity(colours, { style, clarity: asked, blur: glassBlur });
    return `rgba(var(--spice-rgb-main-elevated), ${String(Math.round((1 - clarity) * 100) / 100)})`;
  };
  const parts: string[] = [];

  for (const group of BUTTON_GROUPS) {
    const style = buttonStyleOf(look, group);
    if (style === 'solid') continue;
    const blur = style === 'glass' ? glassBlur : 0;
    const tint = style === 'tinted' ? TINT : '';
    const surface = surfaceFor(style === 'glass' ? 'frosted' : 'tinted');
    if (group !== 'player') {
      const pill = '\n  border-radius: 9999px !important;';
      parts.push(glassRule(GLASS_BUTTONS[group], surface, blur, `${pill}${tint}`));
      // The chosen filter keeps the accent, as glass (owner, 2026-12-12: "even when frosted it gets the primary color").
      if (group === 'library') {
        const strength = Math.round(Math.max(CHOSEN_MIN_OPACITY, 1 - asked) * 100) / 100;
        const word = labelOn(mixColours(colours.main, colours.button, strength));
        const chosen = [`${CHOSEN}:not([class*="legacy-chip"])`, `${CHOSEN} > [class*="chip__inner"]`];
        parts.push(glassRule(chosen, `rgba(var(--spice-rgb-button), ${String(strength)})`, blur, pill));
        parts.push(`${CHOSEN},
${CHOSEN} * {
  color: ${word} !important;
}
`);
      }
      continue;
    }
    // The player: play/pause keeps the accent (see-through), the others get a glass circle.
    const opacity = Math.round((1 - asked) * 100) / 100;
    const label = labelOn(mixColours(colours.player, colours.button, opacity));
    const round = '\n  border-radius: 50% !important;';
    const [play = PLAY, ...others] = GLASS_BUTTONS.player;
    parts.push(glassRule([play], `rgba(var(--spice-rgb-button), ${String(opacity)})`, blur, round));
    parts.push(`${play},
${play} * {
  --essential-base: ${label} !important;
  --text-base: ${label} !important;
  color: ${label};
}
${play} > * {
  background-color: transparent !important;
}
`);
    parts.push(glassRule(others, surface, blur, `${round}${tint}`));
  }

  const heading =
    tinted.length === 0
      ? `Glass buttons (I-016, ADR-0022): ${look.glass.join(', ')}. A see-through fill over a blurred backdrop with a light`
      : glass.length === 0
        ? `Tinted buttons (ADR-0027): ${tinted.join(', ')}. A see-through fill washed with the accent colour, with a light`
        : `Glass and tinted buttons (ADR-0022, ADR-0027): glass ${glass.join(', ')}; tinted ${tinted.join(', ')}. See-through, with a light`;
  return `
/* 7c. ${heading}
      rim; made more opaque if needed to keep the words readable. */
${parts.join('')}`;
}
