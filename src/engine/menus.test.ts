// Glass menus (I-013, ADR-0021): the CSS for the owner's two see-through looks and the rule that keeps menu text readable.
import { describe, expect, it } from 'vitest';
import { contrastRatio } from './contrast';
import {
  GLASS_SURFACES,
  HOVER_LABEL_SURFACES,
  MENU_DEFAULTS,
  readableClarity,
  renderHoverLabelCss,
  renderMenuCss,
  renderMenuHoverCss,
  MENU_ITEM_HOVER,
  type MenuLook,
} from './menus';
import { TEMPLATES } from './templates';

const base = (TEMPLATES[0] as (typeof TEMPLATES)[number]).colours;
const frosted: MenuLook = { style: 'frosted', ...MENU_DEFAULTS.frosted };
const tinted: MenuLook = { style: 'tinted', ...MENU_DEFAULTS.tinted };

const mix = (top: string, under: string, alpha: number): string => {
  const p = (h: string, i: number) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16);
  const c = (i: number) =>
    Math.round(alpha * p(top, i) + (1 - alpha) * p(under, i))
      .toString(16)
      .padStart(2, '0');
  return `#${c(0)}${c(1)}${c(2)}`;
};

describe('renderMenuCss', () => {
  it('writes nothing for the Normal style, so existing designs render exactly as before', () => {
    expect(renderMenuCss(base, { style: 'normal', clarity: 0.5, blur: 20 })).toBe('');
  });

  it('frosted glass: a see-through menu colour with the photo-style blur behind it, on both of Spotify’s menu hooks', () => {
    const css = renderMenuCss(base, { style: 'frosted', clarity: 0.4, blur: 18 });
    expect(css).toContain('[data-encore-id="menu"]');
    expect(css).toContain('.main-contextMenu-menu');
    expect(css).toContain('backdrop-filter: blur(18px)');
    expect(css).toMatch(/background-color: rgba\(var\(--spice-rgb-main-elevated\), 0\.6\) !important/);
  });

  it('tinted: see-through in the design’s accent colour, with no blur', () => {
    const css = renderMenuCss(base, { style: 'tinted', clarity: 0.35, blur: 30 });
    expect(css).toContain('rgba(var(--spice-rgb-button),');
    expect(css).not.toContain('blur(');
    expect(css).toMatch(/rgba\(var\(--spice-rgb-main-elevated\), 0\.65\)/);
  });

  it('covers every kind of pop-up Spotify draws, so the look is the same everywhere (owner, 2026-12-11)', () => {
    const css = renderMenuCss(base, frosted);
    for (const hook of GLASS_SURFACES) expect(css, hook).toContain(hook);
    // The ones the owner saw left solid: the playlist picker under "Add to playlist" (a popover) and the search box's drop-down.
    expect(GLASS_SURFACES).toContain('[data-encore-id="popover"]');
    expect(GLASS_SURFACES).toContain('#search-dropdown > *');
    expect(GLASS_SURFACES).toContain('#recent-searches-dropdown-traits > *');
    // Other menu-like things: drop-down lists, the app menu and select lists.
    expect(GLASS_SURFACES).toContain('[data-encore-id="dropdownList"]');
    expect(GLASS_SURFACES).toContain('[role="menu"]');
  });

  it('does not paint a menu inside a pop-up twice (the pop-up is the glass, the menu in it is clear)', () => {
    const css = renderMenuCss(base, frosted);
    expect(css).toMatch(
      /\[data-encore-id="popover"\] \[data-encore-id="menu"\][^{]*\{[^}]*background: transparent !important/,
    );
    expect(css).toMatch(
      /\[data-encore-id="popover"\] \[data-encore-id="menu"\][^{]*\{[^}]*backdrop-filter: none !important/,
    );
  });

  it('regression: hover tooltips (.main-contextMenu-tippy) keep their own solid background', () => {
    // Spotify's tooltip box carries this class; making it clear left tooltip text floating over the page.
    for (const look of [frosted, tinted]) expect(renderMenuCss(base, look)).not.toContain('.main-contextMenu-tippy');
  });

  it('never makes a menu more see-through than the readable limit, whatever the file asks for', () => {
    const awful = { ...base, 'main-elevated': '#ffffff', sidebar: '#ffffff', main: '#ffffff' }; // text is light on white: unreadable at any clarity
    const css = renderMenuCss(awful, { style: 'frosted', clarity: 0.85, blur: 10 });
    expect(css).toMatch(/rgba\(var\(--spice-rgb-main-elevated\), 1\)/);
  });
});

describe('readableClarity (the menu’s readability rule)', () => {
  it('leaves a readable choice alone', () => {
    expect(readableClarity(base, frosted)).toBe(frosted.clarity);
    expect(readableClarity(base, tinted)).toBe(tinted.clarity);
  });

  it('is zero for the Normal style (nothing to adjust)', () => {
    expect(readableClarity(base, { style: 'normal', clarity: 0.5, blur: 0 })).toBe(0);
  });

  it('lowers the clarity until text is readable even over the lightest backdrop the design can show', () => {
    // Light text on a dark menu, over a pure white sidebar: a very clear menu would show white behind white text.
    const colours = { ...base, text: '#ffffff', subtext: '#e0e0e0', 'main-elevated': '#202020', sidebar: '#ffffff' };
    const got = readableClarity(colours, { style: 'frosted', clarity: 0.85, blur: 10 });
    expect(got).toBeLessThan(0.85);
    const at = (clarity: number) => mix(colours['main-elevated'], '#ffffff', 1 - clarity);
    expect(contrastRatio(colours.text, at(got))).toBeGreaterThanOrEqual(7);
    expect(contrastRatio(colours.subtext, at(got))).toBeGreaterThanOrEqual(4.5);
    // …and it is the clearest that works: one step clearer fails.
    const clearer = got + 0.01;
    const fails = contrastRatio(colours.text, at(clearer)) < 7 || contrastRatio(colours.subtext, at(clearer)) < 4.5;
    expect(fails).toBe(true);
  });

  it('works the same way for a light design (dark text; the worst backdrop is the darkest colour)', () => {
    const colours = { ...base, text: '#000000', subtext: '#202020', 'main-elevated': '#f0f0f0', sidebar: '#000000' };
    const got = readableClarity(colours, { style: 'frosted', clarity: 0.85, blur: 10 });
    expect(got).toBeLessThan(0.85);
    expect(contrastRatio(colours.text, mix('#f0f0f0', '#000000', 1 - got))).toBeGreaterThanOrEqual(7);
  });

  it('never returns more clarity than was asked for', () => {
    for (const clarity of [0, 0.2, 0.5, 0.85]) {
      expect(readableClarity(base, { style: 'frosted', clarity, blur: 5 })).toBeLessThanOrEqual(clarity);
    }
  });
});

describe('hover labels (ADR-0026)', () => {
  /** Deterministic "random" colours. */
  const accents = Array.from(
    { length: 200 },
    (_, i) => `#${(((i + 1) * 2654435761) % 0x1000000).toString(16).padStart(6, '0')}`,
  );

  it('covers both kinds of label Spotify draws', () => {
    expect(HOVER_LABEL_SURFACES).toContain('.main-contextMenu-tippy');
    expect(HOVER_LABEL_SURFACES).toContain('[data-encore-id="tooltip"]');
  });

  it('solid: the picked (accent) colour, with text that stays readable on any accent', () => {
    for (const button of accents) {
      const css = renderHoverLabelCss({ ...base, button }, 'solid');
      expect(css).toContain('background-color: rgb(var(--spice-rgb-button)) !important');
      const text = /color: (#[0-9a-f]{6}) !important/.exec(css)?.[1] ?? '';
      expect(contrastRatio(text, button), button).toBeGreaterThanOrEqual(4.5);
      expect(css).not.toContain('backdrop-filter: blur');
    }
  });

  it('frosted: a see-through menu colour over a blur, only as clear as the text allows', () => {
    const css = renderHoverLabelCss(base, 'frosted');
    const opacity = 1 - readableClarity(base, frosted);
    expect(css).toContain(
      `rgba(var(--spice-rgb-main-elevated), ${String(Math.round(opacity * 100) / 100)}) !important`,
    );
    expect(css).toContain(`backdrop-filter: blur(${String(MENU_DEFAULTS.frosted.blur)}px)`);
    expect(css).toContain('color: var(--spice-text) !important');
  });

  it('a label drawn inside a label box stays clear, so the look is not doubled', () => {
    const css = renderHoverLabelCss(base, 'frosted');
    expect(css).toMatch(
      /\.main-contextMenu-tippy \[data-encore-id="tooltip"\][^{]*\{[^}]*background: transparent !important/,
    );
  });
});

describe('menu items under the mouse in the accent colour (owner, 2026-12-24)', () => {
  it('paints the hovered, focused and opened menu items in the accent colour, never the switched-off ones', () => {
    const css = renderMenuHoverCss(base);
    for (const selector of MENU_ITEM_HOVER) expect(css).toContain(selector);
    expect(css).toContain('background-color: rgb(var(--spice-rgb-button)) !important;');
    const older = MENU_ITEM_HOVER.filter((item) => item.startsWith('.main-contextMenu-menuItemButton'));
    const newer = MENU_ITEM_HOVER.filter((item) => item.startsWith('[data-encore-id="menuRow"]'));
    expect([older.length, newer.length]).toEqual([3, 3]);
    expect(older.every((item) => item.includes(':not([aria-disabled="true"])'))).toBe(true);
    expect(newer.every((item) => item.includes(':not([data-disabled])'))).toBe(true);
  });

  it('keeps the hovered item readable on every template: its text is black or white, whichever reads better (4.5:1)', () => {
    for (const template of TEMPLATES) {
      const css = renderMenuHoverCss(template.colours);
      const text = /color: (#[0-9a-f]{6}) !important;/.exec(css)?.[1] as string;
      expect(contrastRatio(text, template.colours.button), template.id).toBeGreaterThanOrEqual(4.5);
    }
  });
});
