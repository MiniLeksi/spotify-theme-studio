// Readability: WCAG 2.x contrast and the rules C1–C5 of docs/reference/readability-rules.md (normative; changing a
// threshold needs an ADR). C6 (wallpaper) arrives with the wallpaper renderer (I-004 / Phase A step A11).
//
// Fixing only ever moves OKLCH lightness, so a theme keeps its hue and colourfulness (palette-rules invariant 2).

import { hexToOklch, oklchToHex, parseHex, srgbToLinear, type Oklch } from './colour';
import { ROLE_LABELS, ROLES, type Colours, type Role } from './roles';

/** Rule ids as in readability-rules.md. C4 (label on the accent) is guaranteed by {@link labelOn}. */
export type RuleId = 'C1' | 'C2' | 'C3' | 'C5';

/** A foreground role that must reach `minimum` contrast on each background role. */
export interface ReadabilityRule {
  readonly id: RuleId;
  readonly foreground: Role;
  readonly backgrounds: readonly Role[];
  readonly minimum: number;
}

/**
 * The enforced rules, in the order they are fixed. C5's "selected-row tint" is checked at full strength: any
 * translucent tint over `main` only moves it towards `main`, which contrasts more with `text`, so full strength is
 * the worst case whatever opacity Spicetify uses.
 */
export const READABILITY_RULES: readonly ReadabilityRule[] = [
  { id: 'C1', foreground: 'text', backgrounds: ['main', 'sidebar', 'player', 'card', 'main-elevated'], minimum: 7 },
  { id: 'C2', foreground: 'subtext', backgrounds: ['main', 'sidebar', 'player', 'card'], minimum: 4.5 },
  { id: 'C3', foreground: 'button', backgrounds: ['main', 'player'], minimum: 3 },
  { id: 'C5', foreground: 'text', backgrounds: ['highlight', 'selected-row'], minimum: 4.5 },
];

/** One pair below its minimum. */
export interface ReadabilityFailure {
  rule: RuleId;
  foreground: Role;
  background: Role;
  ratio: number;
  minimum: number;
}

/** One colour the engine changed, with a plain-language note for the owner (palette-rules invariant 6). */
export interface Adjustment {
  /** The rule that first needed the change. */
  rule: RuleId;
  /** The colour that was changed. */
  role: Role;
  /** The colour it had to stay readable against. */
  against: Role;
  direction: 'lighter' | 'darker';
  from: string;
  to: string;
  note: string;
}

export interface ReadabilityResult {
  colours: Colours;
  /** One entry per changed role, in the order the changes were first made. */
  adjustments: Adjustment[];
  /** Pairs that could not be fixed because rules pulled the same colour in opposite directions. Empty for every
   * scheme the generator makes (property-tested); callers must not apply a theme with entries here. */
  unresolved: ReadabilityFailure[];
}

/** Lightness step per move (readability-rules.md, step 2). */
const STEP = 0.01;
/** Safety bound per pair per pass (step 5). 100 foreground + 100 background steps always reach 21:1. */
const MAX_STEPS = 200;
/** Passes over all rules; fixing one pair can disturb another, so repeat until nothing changes. */
const MAX_PASSES = 20;

/**
 * WCAG 2.x relative luminance (0 = black, 1 = white).
 *
 * @example
 * relativeLuminance('#777777'); // ≈ 0.184
 */
export function relativeLuminance(hex: string): number {
  const { r, g, b } = parseHex(hex);
  return 0.2126 * srgbToLinear(r) + 0.7152 * srgbToLinear(g) + 0.0722 * srgbToLinear(b);
}

/**
 * WCAG 2.x contrast ratio, 1…21, order-independent.
 *
 * @example
 * contrastRatio('#777777', '#ffffff'); // ≈ 4.48
 */
export function contrastRatio(a: string, b: string): number {
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/**
 * Black or white, whichever reads better on `background` (rule C4). Always ≥ 4.5:1: the worst case is a
 * background where both tie, at about 4.58:1.
 *
 * @example
 * labelOn('#1db954'); // '#000000'
 */
export function labelOn(background: string): '#000000' | '#ffffff' {
  return contrastRatio('#000000', background) >= contrastRatio('#ffffff', background) ? '#000000' : '#ffffff';
}

/**
 * Every pair that breaks a rule, in rule order. Empty means readable.
 *
 * @example
 * checkReadability(scheme).length === 0; // safe to apply
 */
export function checkReadability(colours: Colours): ReadabilityFailure[] {
  const failures: ReadabilityFailure[] = [];
  for (const rule of READABILITY_RULES) {
    for (const background of rule.backgrounds) {
      const ratio = contrastRatio(colours[rule.foreground], colours[background]);
      if (ratio < rule.minimum) {
        failures.push({ rule: rule.id, foreground: rule.foreground, background, ratio, minimum: rule.minimum });
      }
    }
  }
  return failures;
}

/** A colour being adjusted: the wanted OKLCH (chroma kept as asked, the screen clamps it) and its hex. */
interface Working {
  lch: Oklch;
  hex: string;
}

/** Dark themes have light text on dark surfaces; light themes the reverse. */
export type Mode = 'dark' | 'light';

/**
 * Fixes every failing pair by moving OKLCH lightness only (readability-rules.md, "Fixing algorithm"):
 * the foreground moves in 0.01 steps (lighter in dark mode, darker in light mode); once it reaches pure white or
 * black, the background moves the other way. Returns new colours, one plain note per changed colour, and any pairs
 * left unfixable. Pure and deterministic.
 *
 * Why the direction comes from `mode` and not from each pair: "away from this background" can pull one colour
 * two ways (secondary text darker than the background pushes the background lighter while main text needs it
 * darker), and the fix never settles; the 300-scheme property test found exactly that. With one direction for all
 * foregrounds and the opposite for all backgrounds, every move helps every rule, so it always settles.
 *
 * @example
 * const { colours, adjustments } = enforceReadability(scheme, 'dark');
 * adjustments[0]?.note; // 'Secondary text made lighter so it reads clearly on the background.'
 */
export function enforceReadability(input: Colours, mode: Mode): ReadabilityResult {
  const work = new Map<Role, Working>(
    ROLES.map((role) => [role, { lch: hexToOklch(input[role]), hex: normal(input[role]) }]),
  );
  const firstCause = new Map<Role, { rule: RuleId; against: Role }>();
  const get = (role: Role): Working => work.get(role) as Working;

  const move = (role: Role, delta: number, rule: RuleId, against: Role): boolean => {
    const w = get(role);
    const l = round(w.lch.l + delta);
    if (l < 0 || l > 1) return false;
    w.lch = { ...w.lch, l };
    w.hex = oklchToHex(w.lch);
    if (!firstCause.has(role)) firstCause.set(role, { rule, against });
    return true;
  };

  for (let pass = 0; pass < MAX_PASSES; pass++) {
    let changed = false;
    for (const rule of READABILITY_RULES) {
      for (const background of rule.backgrounds) {
        const fg = get(rule.foreground);
        const bg = get(background);
        if (contrastRatio(fg.hex, bg.hex) >= rule.minimum) continue;
        changed = true;
        const delta = mode === 'dark' ? STEP : -STEP;
        for (let step = 0; step < MAX_STEPS && contrastRatio(fg.hex, bg.hex) < rule.minimum; step++) {
          if (!move(rule.foreground, delta, rule.id, background)) move(background, -delta, rule.id, rule.foreground);
        }
      }
    }
    if (!changed) break;
  }

  const colours = Object.fromEntries(ROLES.map((role) => [role, get(role).hex])) as Colours;
  const adjustments: Adjustment[] = [];
  for (const [role, cause] of firstCause) {
    const from = normal(input[role]);
    const to = colours[role];
    // Moves are one-directional, so a moved colour never ends where it started: every entry is a real change.
    const direction = hexToOklch(to).l > hexToOklch(from).l ? 'lighter' : 'darker';
    adjustments.push({ ...cause, role, direction, from, to, note: noteFor(role, direction, cause.against) });
  }
  return { colours, adjustments, unresolved: checkReadability(colours) };
}

/** The sentence the owner sees, e.g. "Secondary text made lighter so it reads clearly on the background." */
function noteFor(role: Role, direction: 'lighter' | 'darker', against: Role): string {
  const isForeground = READABILITY_RULES.some((r) => r.foreground === role && r.backgrounds.includes(against));
  return isForeground
    ? `${ROLE_LABELS[role]} made ${direction} so it reads clearly on ${lower(ROLE_LABELS[against])}.`
    : `${ROLE_LABELS[role]} made ${direction} so ${lower(ROLE_LABELS[against])} reads clearly on it.`;
}

function lower(label: string): string {
  return label.startsWith('The ') ? `the ${label.slice(4)}` : label.charAt(0).toLowerCase() + label.slice(1);
}

/** Lowercase #rrggbb form of any accepted hex (so unchanged colours still come out normalised). */
function normal(hex: string): string {
  const { r, g, b } = parseHex(hex);
  const byte = (v: number) =>
    Math.round(v * 255)
      .toString(16)
      .padStart(2, '0');
  return `#${byte(r)}${byte(g)}${byte(b)}`;
}

/** Keeps repeated 0.01 steps exact (0.1 + 0.2 ≠ 0.3 in floating point). */
function round(l: number): number {
  return Math.round(l * 1e6) / 1e6;
}
