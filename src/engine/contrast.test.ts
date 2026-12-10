import { describe, expect, it } from 'vitest';
import { hexToOklch, inGamut, oklchToRgb, toHex } from './colour';
import {
  checkReadability,
  contrastRatio,
  enforceReadability,
  labelOn,
  READABILITY_RULES,
  relativeLuminance,
} from './contrast';
import { seededRandom } from './random';
import { ROLES, type Colours, type Role } from './roles';

/** A comfortably readable dark scheme (every rule passes with room to spare). */
const GOOD_DARK: Colours = {
  text: '#ffffff',
  subtext: '#b3b3b3',
  main: '#121212',
  'main-elevated': '#242424',
  highlight: '#2a2a2a',
  'highlight-elevated': '#333333',
  sidebar: '#000000',
  player: '#000000',
  card: '#181818',
  shadow: '#000000',
  'selected-row': '#3a3a3a',
  button: '#1db954',
  'button-active': '#1ed760',
  'button-disabled': '#535353',
  'tab-active': '#333333',
  notification: '#4687d6',
  'notification-error': '#e22134',
  misc: '#7f7f7f',
};

describe('relativeLuminance and contrastRatio (WCAG 2.x)', () => {
  it('gives white 1 and black 0', () => {
    expect(relativeLuminance('#ffffff')).toBeCloseTo(1, 6);
    expect(relativeLuminance('#000000')).toBe(0);
  });

  it('gives white on black the maximum ratio, 21', () => {
    expect(contrastRatio('#ffffff', '#000000')).toBeCloseTo(21, 6);
  });

  it('gives #777777 on white about 4.48 (the classic "just fails AA" grey)', () => {
    expect(contrastRatio('#777777', '#ffffff')).toBeCloseTo(4.48, 2);
  });

  it('does not care which colour is in front', () => {
    expect(contrastRatio('#1db954', '#121212')).toBe(contrastRatio('#121212', '#1db954'));
  });
});

describe('labelOn (C4: the label colour on the accent)', () => {
  it('puts black on light accents and white on dark ones', () => {
    expect(labelOn('#ffffff')).toBe('#000000');
    expect(labelOn('#1db954')).toBe('#000000');
    expect(labelOn('#000000')).toBe('#ffffff');
    expect(labelOn('#3b0a8f')).toBe('#ffffff');
  });

  it('always reaches 4.5:1 on any accent (200 seeded random accents)', () => {
    const next = seededRandom(4);
    for (let i = 0; i < 200; i++) {
      const button = toHex({ r: next(), g: next(), b: next() });
      expect(contrastRatio(labelOn(button), button)).toBeGreaterThanOrEqual(4.5);
    }
  });
});

describe('checkReadability', () => {
  it('finds nothing wrong with a readable scheme', () => {
    expect(checkReadability(GOOD_DARK)).toEqual([]);
  });

  it('reports each failing pair with its rule, colours and ratio', () => {
    const failures = checkReadability({ ...GOOD_DARK, subtext: '#3a3a3a' });
    expect(failures).toContainEqual(
      expect.objectContaining({ rule: 'C2', foreground: 'subtext', background: 'main', minimum: 4.5 }),
    );
    expect(failures.every((f) => f.ratio < f.minimum)).toBe(true);
  });
});

describe('enforceReadability', () => {
  it('leaves a readable scheme exactly as it was, with no notes', () => {
    const result = enforceReadability(GOOD_DARK, 'dark');
    expect(result.colours).toEqual(GOOD_DARK);
    expect(result.adjustments).toEqual([]);
    expect(result.unresolved).toEqual([]);
  });

  // One broken scheme per rule C1, C2, C3, C5 (C4 can't fail: labelOn always reaches 4.5).
  const BROKEN: [string, Partial<Colours>, Role, Role][] = [
    ['C1', { text: '#8a8f99' }, 'text', 'card'],
    ['C2', { subtext: '#45484f' }, 'subtext', 'main'],
    ['C3', { button: '#3b2a10' }, 'button', 'main'],
    ['C5', { 'selected-row': '#d0d0d0' }, 'text', 'selected-row'],
  ];

  it.each(BROKEN)('fixes a %s failure so every rule passes', (_rule, change) => {
    const result = enforceReadability({ ...GOOD_DARK, ...change }, 'dark');
    expect(checkReadability(result.colours)).toEqual([]);
    expect(result.unresolved).toEqual([]);
  });

  it.each(BROKEN)('explains the %s fix in plain words, once per changed colour', (rule, change, fg, bg) => {
    const { adjustments } = enforceReadability({ ...GOOD_DARK, ...change }, 'dark');
    expect(adjustments.length).toBeGreaterThan(0);
    const roles = adjustments.map((a) => a.role);
    expect(new Set(roles).size).toBe(roles.length);
    const [first] = adjustments;
    expect(first?.rule).toBe(rule);
    expect([fg, bg]).toContain(first?.role);
    expect(first?.note).toMatch(/made (lighter|darker) so .* reads? clearly/);
  });

  it('moves only lightness: hue and colourfulness stay (apart from what the screen can show)', () => {
    const before = { ...GOOD_DARK, button: '#3b2a10' };
    const after = enforceReadability(before, 'dark').colours.button;
    const a = hexToOklch(before.button);
    const b = hexToOklch(after);
    expect(b.l).toBeGreaterThan(a.l);
    expect(Math.abs(b.h - a.h)).toBeLessThan(3);
    const chromaKept = b.c >= a.c - 0.005;
    const atScreenLimit = !inGamut(oklchToRgb({ l: b.l, c: b.c + 0.01, h: b.h }));
    expect(chromaKept || atScreenLimit).toBe(true);
  });

  it('moves the background when the text is already as light as it can be', () => {
    const result = enforceReadability({ ...GOOD_DARK, card: '#8c8c8c' }, 'dark'); // white text can't get whiter
    expect(result.colours.text).toBe('#ffffff');
    expect(hexToOklch(result.colours.card).l).toBeLessThan(hexToOklch('#8c8c8c').l);
    expect(result.adjustments).toContainEqual(
      expect.objectContaining({ role: 'card', direction: 'darker', rule: 'C1' }),
    );
  });

  it('works the same way for light themes (dark text moves darker)', () => {
    const light: Colours = {
      ...GOOD_DARK,
      text: '#5c5c5c',
      subtext: '#6a6a6a',
      main: '#ffffff',
      card: '#f4f4f4',
      sidebar: '#ececec',
      player: '#ececec',
      'main-elevated': '#f8f8f8',
      highlight: '#e0e0e0',
      'selected-row': '#dddddd',
      button: '#1db954',
    };
    const result = enforceReadability(light, 'light');
    expect(checkReadability(result.colours)).toEqual([]);
    expect(hexToOklch(result.colours.text).l).toBeLessThan(hexToOklch('#5c5c5c').l);
  });

  it('is deterministic and always returns every role as lowercase #rrggbb', () => {
    const input = { ...GOOD_DARK, text: '#8A8F99', subtext: '#45484F' };
    const a = enforceReadability(input, 'dark');
    expect(enforceReadability(input, 'dark')).toEqual(a);
    expect(Object.keys(a.colours).sort()).toEqual([...ROLES].sort());
    for (const hex of Object.values(a.colours)) expect(hex).toMatch(/^#[0-9a-f]{6}$/);
  });

  it('makes 300 seeded random dark and light schemes readable', () => {
    const next = seededRandom(1234);
    const pick = (lo: number, hi: number) =>
      toHex({ r: lo + next() * (hi - lo), g: lo + next() * (hi - lo), b: lo + next() * (hi - lo) });
    for (let i = 0; i < 300; i++) {
      const dark = i % 2 === 0;
      const surface = () => (dark ? pick(0, 0.35) : pick(0.65, 1));
      const ink = () => pick(0, 1);
      const colours = Object.fromEntries(ROLES.map((r) => [r, surface()])) as Colours;
      colours.text = ink();
      colours.subtext = ink();
      colours.button = ink();
      colours['selected-row'] = ink();
      const result = enforceReadability(colours, dark ? 'dark' : 'light');
      expect(result.unresolved, `scheme ${String(i)}: ${JSON.stringify(colours)}`).toEqual([]);
      expect(checkReadability(result.colours)).toEqual([]);
    }
  });

  // Bolt log I-002 U-02: with "move away from this background" per pair, secondary text darker than the background
  // pushed the background lighter while main text needed it darker, and the fix never settled.
  it('regression: settles when secondary text starts darker than the background', () => {
    const scheme6: Colours = {
      text: '#374abc',
      subtext: '#1e1213',
      main: '#3d1704',
      'main-elevated': '#2a4147',
      highlight: '#2e0f0b',
      'highlight-elevated': '#58251f',
      sidebar: '#560258',
      player: '#334849',
      card: '#0a383e',
      shadow: '#532e36',
      'selected-row': '#3318a9',
      button: '#f30761',
      'button-active': '#364718',
      'button-disabled': '#382a52',
      'tab-active': '#42240c',
      notification: '#2a2c49',
      'notification-error': '#190319',
      misc: '#59100e',
    };
    const result = enforceReadability(scheme6, 'dark');
    expect(result.unresolved).toEqual([]);
    expect(checkReadability(result.colours)).toEqual([]);
  });

  it('lists the rules it enforces, matching docs/reference/readability-rules.md', () => {
    expect(READABILITY_RULES.map((r) => [r.id, r.foreground, r.backgrounds, r.minimum])).toEqual([
      ['C1', 'text', ['main', 'sidebar', 'player', 'card', 'main-elevated'], 7],
      ['C2', 'subtext', ['main', 'sidebar', 'player', 'card'], 4.5],
      ['C3', 'button', ['main', 'player'], 3],
      ['C5', 'text', ['highlight', 'selected-row'], 4.5],
    ]);
  });
});
