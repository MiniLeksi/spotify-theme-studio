// Glass buttons (I-016, ADR-0022): per group of Spotify's buttons the owner picks Solid (as before) or Glass.
import { describe, expect, it } from 'vitest';
import { BUTTON_DEFAULTS, BUTTON_GROUPS, GLASS_BUTTONS, renderButtonCss, type ButtonLook } from './buttons';
import { contrastRatio, labelOn } from './contrast';
import { readableClarity } from './menus';
import { schemeFromSeed } from './scheme';
import { mixColours } from './wallpaper';

const colours = schemeFromSeed('#1db954', 'dark').colours;
const look = (glass: ButtonLook['glass'], more: Partial<ButtonLook> = {}): ButtonLook => ({
  glass,
  ...BUTTON_DEFAULTS,
  ...more,
});
/** The rules of the stylesheet, comments removed, as [selector list, body] pairs. */
const rules = (css: string): [string, string][] =>
  css
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .split('}')
    .filter((rule) => rule.includes('{'))
    .map((rule) => rule.split('{') as [string, string]);

describe('renderButtonCss', () => {
  it('is empty when no group is glass, so such a design renders exactly as before', () => {
    expect(renderButtonCss(colours, look([]))).toBe('');
  });

  it('has three groups: the top bar, the library and the player', () => {
    expect(BUTTON_GROUPS).toEqual(['top-bar', 'library', 'player']);
  });

  it('styles only the groups that are glass', () => {
    for (const group of BUTTON_GROUPS) {
      const css = renderButtonCss(colours, look([group]));
      for (const other of BUTTON_GROUPS) {
        for (const selector of GLASS_BUTTONS[other]) {
          expect(css.includes(selector), `${group}: ${selector}`).toBe(other === group);
        }
      }
    }
  });

  it('covers the buttons the owner underlined, and the play, skip, shuffle and repeat buttons', () => {
    const all = BUTTON_GROUPS.flatMap((group) => GLASS_BUTTONS[group]).join('\n');
    for (const hook of [
      'main-globalNav-navLink', // Home
      'main-topBar-searchBar', // the search box
      'main-yourLibraryX-header', // + Create
      'data-encore-id="chip"', // Playlists, Podcasts, Albums, Artists
      'control-button-playpause',
      'control-button-skip-back',
      'control-button-skip-forward',
      'control-button-shuffle',
      'control-button-repeat',
    ]) {
      expect(all).toContain(hook);
    }
  });

  it('blurs what is behind and makes the colour see-through; blur 0 writes no blur', () => {
    const css = renderButtonCss(colours, look(['top-bar'], { clarity: 0.45, blur: 14 }));
    expect(css).toContain('backdrop-filter: blur(14px)');
    expect(css).toMatch(/rgba\(var\(--spice-rgb-main-elevated\), 0\.\d+\)/);
    expect(renderButtonCss(colours, look(['top-bar'], { blur: 0 }))).not.toContain('backdrop-filter');
  });

  it('keeps words readable: never clearer than the menu rule allows', () => {
    const asked = look(['library'], { clarity: 0.85 });
    const clarity = readableClarity(colours, { style: 'frosted', clarity: 0.85, blur: 14 });
    const opacity = Math.round((1 - clarity) * 100) / 100;
    expect(renderButtonCss(colours, asked)).toContain(`rgba(var(--spice-rgb-main-elevated), ${String(opacity)})`);
  });

  it('the glass play button keeps its accent colour and an icon that can be seen (at least 3:1)', () => {
    for (const clarity of [0, 0.45, 0.85]) {
      const css = renderButtonCss(colours, look(['player'], { clarity }));
      const match = /rgba\(var\(--spice-rgb-button\), (0?\.\d+|1)\)/.exec(css);
      expect(match, 'the play button is see-through accent').not.toBeNull();
      const shown = mixColours(colours.player, colours.button, Number(match?.[1]));
      expect(css).toContain(`--essential-base: ${labelOn(shown)}`);
      expect(contrastRatio(labelOn(shown), shown)).toBeGreaterThanOrEqual(3);
    }
  });

  it('leaves the chosen (selected) library filter solid, so it still stands out', () => {
    const chips = GLASS_BUTTONS.library.filter((selector) => selector.includes('data-encore-id="chip"'));
    expect(chips.length).toBeGreaterThan(0);
    for (const selector of chips) expect(selector).toContain(':not([aria-checked="true"])');
  });

  it('every rule has a selector and a body (the stylesheet is well formed)', () => {
    const css = renderButtonCss(colours, look(['top-bar', 'library', 'player']));
    for (const [selector, body] of rules(css)) {
      expect(selector.trim().length).toBeGreaterThan(0);
      expect(body.trim().length).toBeGreaterThan(0);
    }
    expect(css.split('{').length).toBe(css.split('}').length);
  });
});

describe('tinted buttons (ADR-0027): see-through in the accent colour, no blur, like the tinted menus', () => {
  const tinted = (groups: ButtonLook['glass'], more: Partial<ButtonLook> = {}): ButtonLook =>
    look([], { tinted: groups, ...more });
  const TINT = 'linear-gradient(rgba(var(--spice-rgb-button), 0.18), rgba(var(--spice-rgb-button), 0.18))';

  it('washes only the tinted groups with the accent, and never blurs them', () => {
    for (const group of BUTTON_GROUPS) {
      const css = renderButtonCss(colours, tinted([group], { blur: 30 }));
      expect(css).toContain('/* 7c. Tinted buttons');
      expect(css).toContain(TINT);
      expect(css).not.toContain('backdrop-filter');
      for (const other of BUTTON_GROUPS) {
        for (const selector of GLASS_BUTTONS[other]) {
          expect(css.includes(selector), `${group}: ${selector}`).toBe(other === group);
        }
      }
    }
  });

  it('can sit beside glass: the glass group blurs, the tinted group is washed', () => {
    const css = renderButtonCss(colours, look(['top-bar'], { tinted: ['library'] }));
    expect(css).toContain('/* 7c. Glass and tinted buttons');
    const rulesWith = (selector: string) =>
      rules(css)
        .filter(([list]) => list.includes(selector))
        .map(([, body]) => body)
        .join('');
    expect(rulesWith('main-globalNav-navLink')).toContain('backdrop-filter');
    expect(rulesWith('main-globalNav-navLink')).not.toContain(TINT);
    expect(rulesWith('main-yourLibraryX-header')).toContain(TINT);
    expect(rulesWith('main-yourLibraryX-header')).not.toContain('backdrop-filter');
  });

  it('keeps words readable by the tinted rule, never clearer than it allows', () => {
    const clarity = readableClarity(colours, { style: 'tinted', clarity: 0.85, blur: 0 });
    const opacity = Math.round((1 - clarity) * 100) / 100;
    expect(renderButtonCss(colours, tinted(['library'], { clarity: 0.85 }))).toContain(
      `rgba(var(--spice-rgb-main-elevated), ${String(opacity)})`,
    );
  });

  it('regression: a glass-only design writes the same words as before tinted existed', () => {
    expect(renderButtonCss(colours, look(['player'], { tinted: [] }))).toBe(renderButtonCss(colours, look(['player'])));
    expect(renderButtonCss(colours, look(['player']))).toContain('/* 7c. Glass buttons (I-016, ADR-0022): player.');
  });
});
