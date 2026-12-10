// The owner's per-part styles (I-006 U-01): keeping part colours readable, and turning `theme.parts` into CSS.
// What each part is, where it sits and what may change lives in the catalogue (parts.ts).

import { parseHex } from './colour';
import { contrastRatio, labelOn, type Mode } from './contrast';
import { PART_CATALOGUE, PART_IDS, PARTS, type PartId, type PartProperty } from './parts';
import { ROLE_LABELS, type Colours } from './roles';
import { moveLightnessUntil } from './search';
import type { FontRef, PartStyle, Theme } from './theme';

type Parts = Theme['parts'];

/** The result of {@link enforcePartReadability}. */
export interface PartFix {
  parts: Parts;
  /** Plain-language notes for `theme.adjustments`. */
  notes: string[];
}

const lowerFirst = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

/**
 * Makes every part colour readable, the same way the scheme is (only lightness moves):
 * text and icons move away from what they sit on; a surface colour moves away from the text on it.
 * Switched-off parts and parts without a colour are left alone. The input is not modified.
 *
 * @example
 * enforcePartReadability({ 'song-titles': { colour: '#203020' } }, colours, 'dark').notes;
 * // ['Song titles colour made lighter so it reads clearly on the background.']
 */
export function enforcePartReadability(parts: Parts, colours: Colours, mode: Mode): PartFix {
  const fixed: Parts = { ...parts };
  const notes: string[] = [];
  const dark = mode === 'dark';
  for (const id of PART_IDS) {
    const style = parts[id];
    if (!style?.colour || style.off === true) continue;
    const spec = PART_CATALOGUE[id];
    const isSurface = spec.kind === 'surface';
    // Text on a dark theme gets lighter; a surface under light text gets darker (and the reverse in light themes).
    const lighter = isSurface ? !dark : dark;
    const ok = isSurface
      ? (hex: string) => contrastRatio(colours.text, hex) >= 7 && contrastRatio(colours.subtext, hex) >= 4.5
      : (hex: string) => contrastRatio(hex, colours[spec.background]) >= spec.minimum;
    const colour = moveLightnessUntil(style.colour, lighter, ok);
    if (colour === style.colour) continue;
    fixed[id] = { ...style, colour };
    const how = lighter ? 'lighter' : 'darker';
    notes.push(
      isSurface
        ? `${PARTS[id]} colour made ${how} so text reads clearly on it.`
        : `${PARTS[id]} colour made ${how} so it reads clearly on ${lowerFirst(ROLE_LABELS[spec.background])}.`,
    );
  }
  return { parts: fixed, notes };
}

/**
 * A font name inside a CSS string. Real font names use letters, digits, spaces and a few marks (`Noto Sans JP`,
 * `M+ 1p`), so everything else is dropped: no quote, brace or semicolon can reach the CSS. Escaping stays as a second guard.
 */
function cssString(text: string): string {
  const safe = text.replace(/[^\p{L}\p{N} _.'+&-]/gu, '').trim();
  return `"${safe.replace(/[\\"]/g, '\\$&')}"`;
}
function rgba(hex: string, opacity: number): string {
  const { r, g, b } = parseHex(hex);
  return `rgba(${[r, g, b].map((v) => String(Math.round(v * 255))).join(', ')}, ${String(opacity)})`;
}

const px = (n: number) => `${String(n)}px`;

/** The CSS declarations for one part, only for what the catalogue allows it to change. */
function declarations(id: PartId, style: PartStyle, fonts: readonly FontRef[]): string[] {
  const spec = PART_CATALOGUE[id];
  const allowed = (p: PartProperty) => spec.allows.includes(p);
  const out: string[] = [];
  const family = fonts.find((f) => f.id === style.font)?.family;
  if (allowed('font') && family !== undefined) out.push(`font-family: ${cssString(family)}, sans-serif`);
  if (allowed('size') && style.size !== undefined) out.push(`font-size: ${px(style.size)}`);
  if (allowed('weight') && style.weight !== undefined) out.push(`font-weight: ${String(style.weight)}`);
  if (allowed('colour') && style.colour !== undefined) {
    if (spec.kind === 'surface') out.push(`background-color: ${style.colour}`);
    else if (spec.kind === 'button') out.push(`background-color: ${style.colour}`, `color: ${labelOn(style.colour)}`);
    else out.push(`color: ${style.colour}`);
  }
  if (allowed('radius') && style.radius !== undefined) out.push(`border-radius: ${px(style.radius)}`);
  if (allowed('spacing') && style.spacing !== undefined) out.push(`padding: ${px(style.spacing)}`);
  if (allowed('border') && style.border) {
    out.push(`border: ${px(style.border.width)} ${style.border.style} ${style.border.colour}`);
  }
  const shadow = allowed('shadow') ? style.shadow : undefined;
  const glow = allowed('glow') ? style.glow : undefined;
  const effects = [
    ...(shadow ? [{ x: shadow.x, y: shadow.y, blur: shadow.blur, colour: rgba(shadow.colour, shadow.opacity) }] : []),
    ...(glow ? [{ x: 0, y: 0, blur: glow.blur, colour: rgba(glow.colour, glow.opacity) }] : []),
  ];
  if (effects.length > 0) {
    if (spec.kind === 'text') {
      out.push(`text-shadow: ${effects.map((e) => `${px(e.x)} ${px(e.y)} ${px(e.blur)} ${e.colour}`).join(', ')}`);
    } else if (spec.kind === 'icon') {
      out.push(
        `filter: ${effects.map((e) => `drop-shadow(${px(e.x)} ${px(e.y)} ${px(e.blur)} ${e.colour})`).join(' ')}`,
      );
    } else {
      out.push(`box-shadow: ${effects.map((e) => `${px(e.x)} ${px(e.y)} ${px(e.blur)} ${e.colour}`).join(', ')}`);
    }
  }
  return out;
}

/**
 * The CSS for the owner's per-part styles, in catalogue order (so `everything` comes first and single parts override it).
 * Colours are made readable first, so even a hand-edited file can't produce unreadable text. Rules use `!important`:
 * the owner's choice for a part must beat Spotify's own text styles. Text parts also style their children, which
 * is where Spotify often puts the text itself.
 *
 * @example
 * renderPartStyles(theme); // '\n/* 8. Part styles … *\/\n.main-trackList-rowTitle,\n.main-trackList-rowTitle * {\n  font-size: 15px !important;\n}\n'
 */
export function renderPartStyles(theme: Theme): string {
  const { parts } = enforcePartReadability(theme.parts, theme.colours, theme.mode);
  const rules: string[] = [];
  for (const id of PART_IDS) {
    const style = parts[id];
    if (!style || style.off === true) continue;
    const lines = declarations(id, style, theme.fonts);
    if (lines.length === 0) continue;
    const spec = PART_CATALOGUE[id];
    const selectors = spec.kind === 'text' ? spec.selectors.flatMap((s) => [s, `${s} *`]) : spec.selectors;
    rules.push(
      `/* ${PARTS[id]} */\n${selectors.join(',\n')} {\n${lines.map((l) => `  ${l} !important;`).join('\n')}\n}`,
    );
  }
  if (rules.length === 0) return '';
  return `\n/* 8. Part styles (I-006 U-01): the owner's choices per part, made readable first. */\n${rules.join('\n')}\n`;
}
