// Glass menus (I-013, ADR-0021): Spotify's pop-up menus (the three dots, right-click menus, dropdowns) made see-through.
// Two looks, chosen per design: frosted glass (a see-through menu colour over a blurred backdrop) and tinted (see-through in
// the design's accent colour, no blur). Rule C7 keeps the menu's text readable however clear the owner makes it.
//
// Why a few backdrops are enough (same argument as wallpaper.ts): text in a dark design can only be readable against *darker*
// backgrounds, so readability is monotonic in the backdrop's lightness. Everything the design itself can show behind a menu
// (its panel colours, and the photo wallpaper which C6 already keeps readable) is at least as readable as the worst of the
// design's own colours, so checking those covers them. Artwork and other content outside the design cannot be modelled; the
// menu colour stays at least 15 % opaque for that reason (MENU_CLARITY_MAX).

import { contrastRatio } from './contrast';
import type { Colours } from './roles';
import { smallestPassing } from './search';
import { mixColours } from './wallpaper';

/** The menu looks a design can pick. */
export const MENU_STYLES = ['normal', 'frosted', 'tinted'] as const;
export type MenuStyle = (typeof MENU_STYLES)[number];

/** A design's menu look (the theme file's optional `menus`, ADR-0021). */
export interface MenuLook {
  style: MenuStyle;
  /** 0–0.85: how see-through the menu is. */
  clarity: number;
  /** px, 0–40: how blurred the backdrop is (frosted only). */
  blur: number;
}

/** The first strengths when the owner picks a look. */
export const MENU_DEFAULTS = {
  frosted: { clarity: 0.45, blur: 14 },
  tinted: { clarity: 0.35, blur: 0 },
} as const;

/** The most see-through a menu may be: the menu colour is always at least 15 % opaque. */
export const MENU_CLARITY_MAX = 0.85;
/** The blur slider's maximum, in px. */
export const MENU_BLUR_MAX = 40;
/** How strongly the tinted look colours the menu with the accent. */
const TINT_ALPHA = 0.18;
/** The design colours that can sit behind a menu. */
const BACKDROPS = ['main', 'sidebar', 'player', 'highlight', 'card', 'selected-row'] as const;

/** What a menu looks like over `backdrop`, as one colour: the menu at its opacity, then the accent tint for the tinted look. */
function seenOver(colours: Colours, look: MenuLook, opacity: number, backdrop: string): string {
  const menu = mixColours(backdrop, colours['main-elevated'], opacity);
  return look.style === 'tinted' ? mixColours(menu, colours.button, TINT_ALPHA) : menu;
}

/**
 * The clearest this look may be while the menu's text (7:1) and secondary text (4.5:1) stay readable over every colour the
 * design can show behind it. Never more than asked for; 0 for the Normal style. Rule C7.
 *
 * @example
 * readableClarity(theme.colours, { style: 'frosted', clarity: 0.85, blur: 10 }); // 0.62 on a design with a very light sidebar
 */
export function readableClarity(colours: Colours, look: MenuLook): number {
  if (look.style === 'normal') return 0;
  const asked = Math.min(MENU_CLARITY_MAX, Math.max(0, look.clarity));
  const readable = (opacityPercent: number): boolean =>
    BACKDROPS.every((role) => {
      const shown = seenOver(colours, look, opacityPercent / 100, colours[role]);
      return contrastRatio(colours.text, shown) >= 7 && contrastRatio(colours.subtext, shown) >= 4.5;
    });
  const opacityPercent = smallestPassing(Math.round((1 - asked) * 100), 100, readable);
  return Math.min(asked, (100 - opacityPercent) / 100);
}

/**
 * Every kind of pop-up surface Spotify 1.3.13 draws, as CSS selectors: the right-click and three-dots menus, sub-menus
 * and pop-overs (the playlist picker under "Add to playlist", the device picker, the bell), drop-down lists, and the
 * search box's drop-down (its visible box is the child of the listbox, hence `> *`). Found in Spotify's own interface
 * code (recorded 2026-12-11); hover tooltips are deliberately not here (see the regression test).
 */
export const GLASS_SURFACES: readonly string[] = [
  '[data-encore-id="menu"]',
  '[data-encore-id="popover"]',
  '[data-encore-id="dropdownList"]',
  '[data-encore-id="paginationDropdownList"]',
  '.main-contextMenu-menu',
  '[role="menu"]',
  '#search-dropdown > *',
  '#recent-searches-dropdown-traits > *',
];

/** A menu drawn inside a pop-up: the pop-up is the glass, so the menu in it stays clear (two layers would look dark). */
const NESTED_MENUS = ['[data-encore-id="menu"]', '[role="menu"]', '.main-contextMenu-menu'].map(
  (menu) => `[data-encore-id="popover"] ${menu}`,
);

/**
 * The `user.css` section for the glass menus (section 7b); empty for Normal, so a design without the setting renders
 * exactly as before. The menu colour is made see-through by the readable amount (rule C7), then either blurred (frosted)
 * or washed with the accent colour (tinted).
 *
 * @example
 * renderMenuCss(colours, { style: 'frosted', clarity: 0.45, blur: 14 }); // '/* 7b. Glass menus … *\/ …'
 */
export function renderMenuCss(colours: Colours, look: MenuLook): string {
  if (look.style === 'normal') return '';
  const opacity = Math.round((1 - readableClarity(colours, look)) * 100) / 100;
  const blur = Math.min(MENU_BLUR_MAX, Math.max(0, look.blur));
  const effect =
    look.style === 'frosted' && blur > 0
      ? `\n  -webkit-backdrop-filter: blur(${String(blur)}px);\n  backdrop-filter: blur(${String(blur)}px);`
      : look.style === 'tinted'
        ? `\n  background-image: linear-gradient(rgba(var(--spice-rgb-button), ${String(TINT_ALPHA)}), rgba(var(--spice-rgb-button), ${String(TINT_ALPHA)})) !important;`
        : '';
  return `
/* 7b. Glass menus (I-013, ADR-0021): ${look.style === 'frosted' ? 'frosted glass' : 'tinted'}. The menu colour at ${String(Math.round(opacity * 100))} % opacity so what is behind shows through
      (made more opaque if needed to keep the text readable, rule C7). Applies to every pop-up Spotify draws. */
${GLASS_SURFACES.join(',\n')} {
  background-color: rgba(var(--spice-rgb-main-elevated), ${String(opacity)}) !important;${effect}
}
${NESTED_MENUS.join(',\n')} {
  background: transparent !important;
  -webkit-backdrop-filter: none !important;
  backdrop-filter: none !important;
  box-shadow: none !important;
}
`;
}

/** The looks a design can give Spotify's hover labels (ADR-0026). Without one they stay as Spotify draws them. */
export const HOVER_LABEL_STYLES = ['solid', 'frosted'] as const;
export type HoverLabelStyle = (typeof HOVER_LABEL_STYLES)[number];

/**
 * The little names that show when the mouse rests on a button: Spotify's own label box and the one its newer component
 * library draws (recorded in Spotify 1.3.13's interface code, 2026-12-12).
 */
export const HOVER_LABEL_SURFACES: readonly string[] = ['.main-contextMenu-tippy', '[data-encore-id="tooltip"]'];

/**
 * Black or white, whichever reads better on `background`. One of the two always reaches 4.5:1.
 *
 * @example
 * labelTextOn('#1db954'); // '#000000'
 */
export function labelTextOn(background: string): '#000000' | '#ffffff' {
  return contrastRatio('#000000', background) >= contrastRatio('#ffffff', background) ? '#000000' : '#ffffff';
}

/**
 * The `user.css` section for hover labels (section 7d): solid in the design's accent colour (the picked colour) with
 * readable text, or frosted like the menus (rule C7 keeps the text readable).
 *
 * @example
 * renderHoverLabelCss(colours, 'solid'); // '/* 7d. Hover labels … *\/ …'
 */
export function renderHoverLabelCss(colours: Colours, style: HoverLabelStyle): string {
  const glass = { style: 'frosted', ...MENU_DEFAULTS.frosted } as const;
  const opacity = Math.round((1 - readableClarity(colours, glass)) * 100) / 100;
  const look =
    style === 'solid'
      ? `  background-color: rgb(var(--spice-rgb-button)) !important;
  color: ${labelTextOn(colours.button)} !important;`
      : `  background-color: rgba(var(--spice-rgb-main-elevated), ${String(opacity)}) !important;
  -webkit-backdrop-filter: blur(${String(glass.blur)}px);
  backdrop-filter: blur(${String(glass.blur)}px);
  color: var(--spice-text) !important;`;
  const nested = HOVER_LABEL_SURFACES.map((inner) => `.main-contextMenu-tippy ${inner}`);
  return `
/* 7d. Hover labels (ADR-0026): the names that show when the mouse rests on a button, ${style === 'solid' ? 'solid in the accent colour' : 'frosted glass'}. */
${HOVER_LABEL_SURFACES.join(',\n')} {
${look}
}
${HOVER_LABEL_SURFACES.map((s) => `${s} *`).join(',\n')} {
  color: inherit !important;
}
${nested.join(',\n')} {
  background: transparent !important;
  -webkit-backdrop-filter: none !important;
  backdrop-filter: none !important;
  box-shadow: none !important;
}
`;
}

/**
 * Spotify 1.3.14's two kinds of menu item (read from its unpacked interface code, 2026-12-24): the older button and the newer
 * row. Each marks greyed-out items its own way. The search box in the playlist picker is also a "menu item": left alone.
 */
const OLDER_ITEM = '.main-contextMenu-menuItemButton:not([aria-disabled="true"]):not(:has(input))';
const NEWER_ITEM = '[data-encore-id="menuRow"]:not([data-disabled]):not(:has(input))';

/** The menu item under the mouse, the one reached with the keyboard, and the one whose sub-menu is open. */
export const MENU_ITEM_HOVER: readonly string[] = [
  `${OLDER_ITEM}:hover`,
  `${OLDER_ITEM}:not([aria-checked="true"]):focus`,
  `${OLDER_ITEM}[aria-expanded="true"]`,
  `${NEWER_ITEM}:hover`,
  `${NEWER_ITEM}[data-focused]`,
  `${NEWER_ITEM}[data-open]`,
];

/**
 * The `user.css` section that paints the menu item under the mouse in the design's accent colour instead of Spotify's faint
 * grey (section 7e, every design; the owner asked for it on 2026-12-24). Its text, shortcut letter and icon turn black or
 * white, whichever reads better on the accent (at least 4.5:1, like the hover labels).
 *
 * @example
 * renderMenuHoverCss(colours); // '/* 7e. Menu items under the mouse … *\/ …'
 */
export function renderMenuHoverCss(colours: Colours): string {
  const within = (what: string) => MENU_ITEM_HOVER.map((item) => `${item} ${what}`).join(',\n');
  return `
/* 7e. Menu items under the mouse (owner, 2026-12-24): the item lights up in the accent colour, its text in black or white. */
${MENU_ITEM_HOVER.join(',\n')} {
  background-color: rgb(var(--spice-rgb-button)) !important;
  color: ${labelTextOn(colours.button)} !important;
}
${within('*')} {
  color: inherit !important;
}
${within('[data-encore-id="icon"]')} {
  fill: currentColor !important;
}
`;
}
