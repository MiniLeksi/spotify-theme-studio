// The theme file format, version 1 (docs/reference/theme-file-format.md, ADR-0015): the type, a validator that lists
// every problem in plain words, the schemaVersion migration hook, and serialisation.
// Format v1 already carries parts, fonts, icons and the wallpaper filter, so Phase B never changes it (ADR-0011/0014).

import { parseHex } from './colour';
import type { Mode } from './contrast';
import { isIconId, type IconId } from './icons';
import {
  HOVER_LABEL_STYLES,
  MENU_BLUR_MAX,
  MENU_CLARITY_MAX,
  MENU_STYLES,
  type HoverLabelStyle,
  type MenuLook,
} from './menus';
import { BUTTON_GROUPS, type ButtonLook } from './buttons';
import { GRADIENT_DIM_MAX, GRADIENT_MAX_COLOURS, GRADIENT_MIN_COLOURS, type Gradient } from './gradient';
import { isPartId, type PartId } from './parts';
import { err, ok, type Result } from './result';
import { ROLES, type Colours } from './roles';
import type { Fill } from './scheme';

/** The format version this app writes and reads. */
export const SCHEMA_VERSION = 1;

/** Where a design started. */
export type ThemeSource =
  | { kind: 'colour'; seed: string; fill: Fill }
  | { kind: 'template'; templateId: string; seed?: string }
  | { kind: 'photo'; image: string; accentIndex: number };

/** Photo filters the owner picked (visual-design.md §3). "Film grain" in the UI = `grain` > 0. */
export const WALLPAPER_FILTERS = ['original', 'black-and-white', 'duotone', 'vivid', 'faded'] as const;
export type WallpaperFilter = (typeof WALLPAPER_FILTERS)[number];

/** The blurred photo behind Spotify's panels. Defaults (visual-design.md §3): blur 16, dim 0.55. */
export interface Wallpaper {
  enabled: boolean;
  /** Copied photo, relative to Morphfy JS Atelier's data folder, e.g. `images/<sha256>.jpg`. */
  image: string;
  /** Blur in px, 0–64. */
  blur: number;
  /** Darkening overlay opacity, 0–0.9. Rule C6 may raise it. */
  dim: number;
  filter: WallpaperFilter;
  /** Film-grain strength, 0–1 (0 = none). */
  grain: number;
}

/** A line style for part borders. */
export type BorderStyle = 'solid' | 'dashed' | 'dotted';

/**
 * One part's own look (ADR-0014 list). Every field is optional: unset = the theme's normal look.
 * `off: true` = this design adds no styling to the part (Spotify's own font, size and shape; colours still follow
 * the theme's roles). Used when a template is switched off for a part (I-003 U-04).
 */
export interface PartStyle {
  off?: boolean;
  /** Id of an entry in `theme.fonts`. */
  font?: string;
  /** px, 6–120. */
  size?: number;
  /** 100, 200 … 900. */
  weight?: number;
  colour?: string;
  /** Corner roundness in px, 0–999 (999 = pill). */
  radius?: number;
  /** Inner spacing / row height in px, 0–64. */
  spacing?: number;
  border?: { width: number; colour: string; style: BorderStyle };
  shadow?: { x: number; y: number; blur: number; colour: string; opacity: number };
  glow?: { blur: number; colour: string; opacity: number };
  /** Template id this style was copied from (informational, for the mixing UI). */
  from?: string;
  /**
   * Force (ADR-0019): this part beats any rule Spotify has for it, however specific, and for text and icons reaches everything
   * inside it (for `everything`: the whole page, pop-ups included). Unset or `false` = the normal, gentler rule.
   */
  force?: boolean;
}

/** A font the design uses. Windows fonts are referenced by name; all others are embedded from `file`. */
export interface FontRef {
  id: string;
  family: string;
  source: 'bundled' | 'windows' | 'google' | 'upload';
  /** Relative to Morphfy JS Atelier's data folder, e.g. `assets/fonts/inter.woff2`. Required unless source is `windows`. */
  file?: string;
  weights: number[];
}

/**
 * A replaced icon. `asset` is `pack:<pack>/<icon>` (built-in pack) or a file under `assets/`.
 * `mask` draws the shape in the theme colour; `picture` shows the image as it is.
 */
export interface IconRef {
  asset: string;
  mode: 'mask' | 'picture';
}

/** A complete design (format v1). */
export interface Theme {
  schemaVersion: 1;
  /** kebab-case words + "-" + 4 hex chars; also the color.ini section name. */
  id: string;
  /** Shown in the UI, 1–40 characters. */
  name: string;
  /** True only for shipped templates; never written to disk. */
  builtIn?: boolean;
  source: ThemeSource;
  mode: Mode;
  colours: Colours;
  wallpaper?: Wallpaper;
  /** Glass menus (ADR-0021). Absent means Normal: the design renders exactly as it did before this field existed. */
  menus?: MenuLook;
  /** Hover labels (ADR-0026). Absent means Spotify's own look. */
  hoverLabels?: HoverLabelStyle;
  /** Glass buttons (ADR-0022). Absent means every button stays solid. */
  buttons?: ButtonLook;
  /** Background gradient (ADR-0024). Absent means a plain background; a photo wallpaper, when on, shows instead. */
  gradient?: Gradient;
  parts: Partial<Record<PartId, PartStyle>>;
  fonts: FontRef[];
  icons: Partial<Record<IconId, IconRef>>;
  /** Plain-language readability notes from the engine, shown in the UI. */
  adjustments: string[];
  createdAt: string;
  updatedAt: string;
}

type Json = Record<string, unknown>;

/** One upgrade step: turns a format-n theme object into format n + 1. */
export type Migration = (raw: Record<string, unknown>) => Record<string, unknown>;

/** Upgrades from older formats: MIGRATIONS[n] turns format n into n + 1. Empty while 1 is the only format. */
const MIGRATIONS: Readonly<Record<number, Migration>> = {};

/**
 * The schemaVersion migration hook: applies each step from `version` up to `target`. A future format 2 adds
 * MIGRATIONS[1] (plus an ADR and a test) and nothing else changes.
 *
 * @example
 * migrateTheme(raw, 1); // { ok: true, value: raw } today
 */
export function migrateTheme(
  raw: Record<string, unknown>,
  version: number,
  migrations: Readonly<Record<number, Migration>> = MIGRATIONS,
  target: number = SCHEMA_VERSION,
): Result<Record<string, unknown>, string[]> {
  let current = raw;
  for (let v = version; v < target; v++) {
    const step = migrations[v];
    if (!step) return err([`No upgrade from theme format ${String(v)} exists.`]);
    current = { ...step(current), schemaVersion: v + 1 };
  }
  return ok(current);
}

const ID = /^[a-z0-9]+(-[a-z0-9]+)*-[0-9a-f]{4}$/;
const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const ISO_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/;
/** A file inside Morphfy JS Atelier's data folder: images/… or assets/…, plain names only (no "..", no drive, no "\"). */
const DATA_PATH = /^(images|assets)(\/[A-Za-z0-9_-][A-Za-z0-9._-]*)+$/;
const PACK_ASSET = /^pack:[a-z0-9-]+\/[a-z0-9-]+$/;

const isObject = (v: unknown): v is Json => typeof v === 'object' && v !== null && !Array.isArray(v);
/** A value as it appears in a message: strings quoted, anything else as JSON ("nothing" for undefined). */
const show = (v: unknown): string => {
  if (typeof v === 'string') return `"${v}"`;
  if (v === undefined) return 'nothing';
  return JSON.stringify(v);
};

/** Collects every problem with its path, so the owner sees them all at once. */
class Checker {
  readonly errors: string[] = [];

  fail(message: string): void {
    this.errors.push(message);
  }

  /** Required own property; reports "<path> is missing." when absent. */
  has(obj: Json, key: string, path: string): boolean {
    if (Object.hasOwn(obj, key)) return true;
    this.fail(`${path} is missing.`);
    return false;
  }

  /** Validates a hex colour and stores it lowercase (palette-rules invariant 5). */
  hex(obj: Json, key: string, path: string): void {
    if (!this.has(obj, key, path)) return;
    const value = obj[key];
    if (typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value)) {
      parseHex(value);
      obj[key] = value.toLowerCase();
      return;
    }
    this.fail(`${path} ${show(value)} is not a colour: expected #rrggbb, for example #1db954.`);
  }

  number(obj: Json, key: string, path: string, min: number, max: number): void {
    if (!this.has(obj, key, path)) return;
    const value = obj[key];
    if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max) {
      this.fail(`${path} must be a number from ${String(min)} to ${String(max)}, not ${show(value)}.`);
    }
  }

  optionalNumber(obj: Json, key: string, path: string, min: number, max: number): void {
    if (Object.hasOwn(obj, key)) this.number(obj, key, path, min, max);
  }

  oneOf(obj: Json, key: string, path: string, allowed: readonly string[]): void {
    if (!this.has(obj, key, path)) return;
    const value = obj[key];
    if (typeof value === 'string' && allowed.includes(value)) return;
    const list = allowed.map((a) => `"${a}"`);
    const choices = list.length === 2 ? `${list[0] ?? ''} or ${list[1] ?? ''}` : `one of ${list.join(', ')}`;
    this.fail(`${path} must be ${choices}, not ${show(value)}.`);
  }

  weight(value: unknown, path: string): void {
    if (typeof value === 'number' && Number.isInteger(value / 100) && value >= 100 && value <= 900) return;
    this.fail(`${path} must be one of 100, 200, … 900, not ${show(value)}.`);
  }

  boolean(obj: Json, key: string, path: string): void {
    if (this.has(obj, key, path) && typeof obj[key] !== 'boolean') this.fail(`${path} must be true or false.`);
  }

  dataPath(obj: Json, key: string, path: string): void {
    if (!this.has(obj, key, path)) return;
    const value = obj[key];
    if (typeof value === 'string' && DATA_PATH.test(value)) return;
    this.fail(`${path} ${show(value)} must be a file inside Morphfy JS Atelier's folder, like images/ab12.jpg.`);
  }

  object(obj: Json, key: string, path: string): Json | undefined {
    if (!this.has(obj, key, path)) return undefined;
    const value = obj[key];
    if (isObject(value)) return value;
    this.fail(`${path} must be an object.`);
    return undefined;
  }

  time(obj: Json, key: string, path: string): void {
    if (!this.has(obj, key, path)) return;
    const value = obj[key];
    if (typeof value === 'string' && ISO_TIME.test(value) && !Number.isNaN(Date.parse(value))) return;
    this.fail(`${path} ${show(value)} is not a date and time like 2026-12-10T12:00:00Z.`);
  }
}

/**
 * Reads a theme from parsed JSON: migrates older formats, validates everything, and returns either the theme or
 * every problem in plain words. Unknown fields are kept (forward compatibility); hex colours come back lowercase.
 * The input is not modified.
 *
 * @example
 * const result = parseTheme(JSON.parse(fileText));
 * if (!result.ok) showDamaged(result.error); // ['colours.subtext is missing.', …]
 */
export function parseTheme(input: unknown): Result<Theme, string[]> {
  if (!isObject(input)) return err(['This is not a Morphfy JS Atelier theme (expected a JSON object).']);
  if (!Object.hasOwn(input, 'schemaVersion'))
    return err(['This is not a Morphfy JS Atelier theme (schemaVersion is missing).']);
  const version = input.schemaVersion;
  if (typeof version !== 'number' || !Number.isInteger(version) || version < 1) {
    return err([`schemaVersion must be a whole number of at least 1, not ${show(version)}.`]);
  }
  if (version > SCHEMA_VERSION) {
    return err([
      `This theme was made by a newer Morphfy JS Atelier (format ${String(version)}; this app reads format ${String(SCHEMA_VERSION)}). Update Morphfy JS Atelier to open it.`,
    ]);
  }

  const migrated = migrateTheme(structuredClone(input), version);
  if (!migrated.ok) return migrated;
  const raw = migrated.value;

  const c = new Checker();
  checkIdentity(c, raw);
  checkSource(c, raw);
  c.oneOf(raw, 'mode', 'mode', ['dark', 'light']);
  const colours = c.object(raw, 'colours', 'colours');
  if (colours) for (const role of ROLES) c.hex(colours, role, `colours.${role}`);
  if (Object.hasOwn(raw, 'wallpaper')) checkWallpaper(c, raw);
  if (Object.hasOwn(raw, 'menus')) checkMenus(c, raw);
  if (Object.hasOwn(raw, 'hoverLabels')) c.oneOf(raw, 'hoverLabels', 'hoverLabels', HOVER_LABEL_STYLES);
  if (Object.hasOwn(raw, 'buttons')) checkButtons(c, raw);
  if (Object.hasOwn(raw, 'gradient')) checkGradient(c, raw);
  const fontIds = checkFonts(c, raw);
  checkParts(c, raw, fontIds);
  checkIcons(c, raw);
  if (!Array.isArray(raw.adjustments) || !raw.adjustments.every((a) => typeof a === 'string')) {
    c.fail('adjustments must be a list of sentences.');
  }
  c.time(raw, 'createdAt', 'createdAt');
  c.time(raw, 'updatedAt', 'updatedAt');

  return c.errors.length > 0 ? err(c.errors) : ok(raw as unknown as Theme);
}

function checkIdentity(c: Checker, raw: Json): void {
  if (c.has(raw, 'id', 'id') && !(typeof raw.id === 'string' && ID.test(raw.id))) {
    c.fail(
      `id ${show(raw.id)} must be lowercase words joined by "-" and end with 4 hex characters, like "midnight-7f3a".`,
    );
  }
  if (c.has(raw, 'name', 'name')) {
    const name = raw.name;
    if (typeof name !== 'string' || name.trim().length === 0 || name.length > 40)
      c.fail('name must be 1 to 40 characters.');
    else if (/\p{Cc}/u.test(name)) c.fail('name must be on one line (no line breaks or tab characters).');
  }
  if (Object.hasOwn(raw, 'builtIn')) c.boolean(raw, 'builtIn', 'builtIn');
}

function checkSource(c: Checker, raw: Json): void {
  const source = c.object(raw, 'source', 'source');
  if (!source) return;
  c.oneOf(source, 'kind', 'source.kind', ['colour', 'template', 'photo']);
  if (source.kind === 'colour') {
    c.hex(source, 'seed', 'source.seed');
    c.oneOf(source, 'fill', 'source.fill', ['deep', 'rich', 'light']);
  } else if (source.kind === 'template') {
    if (
      c.has(source, 'templateId', 'source.templateId') &&
      !(typeof source.templateId === 'string' && SLUG.test(source.templateId))
    ) {
      c.fail(`source.templateId ${show(source.templateId)} must be lowercase words joined by "-".`);
    }
    if (Object.hasOwn(source, 'seed')) c.hex(source, 'seed', 'source.seed');
  } else if (source.kind === 'photo') {
    c.dataPath(source, 'image', 'source.image');
    if (
      c.has(source, 'accentIndex', 'source.accentIndex') &&
      !(
        Number.isInteger(source.accentIndex) &&
        (source.accentIndex as number) >= 0 &&
        (source.accentIndex as number) <= 15
      )
    ) {
      c.fail(`source.accentIndex must be a whole number from 0 to 15, not ${show(source.accentIndex)}.`);
    }
  }
}

function checkWallpaper(c: Checker, raw: Json): void {
  const w = c.object(raw, 'wallpaper', 'wallpaper');
  if (!w) return;
  c.boolean(w, 'enabled', 'wallpaper.enabled');
  c.dataPath(w, 'image', 'wallpaper.image');
  c.number(w, 'blur', 'wallpaper.blur', 0, 64);
  c.number(w, 'dim', 'wallpaper.dim', 0, 0.9);
  c.oneOf(w, 'filter', 'wallpaper.filter', WALLPAPER_FILTERS);
  c.number(w, 'grain', 'wallpaper.grain', 0, 1);
}

function checkMenus(c: Checker, raw: Json): void {
  const m = c.object(raw, 'menus', 'menus');
  if (!m) return;
  c.oneOf(m, 'style', 'menus.style', MENU_STYLES);
  c.number(m, 'clarity', 'menus.clarity', 0, MENU_CLARITY_MAX);
  c.number(m, 'blur', 'menus.blur', 0, MENU_BLUR_MAX);
}

function checkGradient(c: Checker, raw: Json): void {
  const g = c.object(raw, 'gradient', 'gradient');
  if (!g) return;
  if (c.has(g, 'colours', 'gradient.colours')) {
    const list = g.colours;
    if (!Array.isArray(list) || list.length < GRADIENT_MIN_COLOURS || list.length > GRADIENT_MAX_COLOURS) {
      c.fail(
        `gradient.colours must be a list of ${String(GRADIENT_MIN_COLOURS)} to ${String(GRADIENT_MAX_COLOURS)} colours.`,
      );
    } else {
      // The same colour rule as everywhere else, entry by entry (and the same lowercasing).
      const entries = Object.fromEntries(list.map((value, i) => [String(i), value as unknown]));
      list.forEach((_, i) => {
        c.hex(entries, String(i), `gradient.colours[${String(i)}]`);
      });
      g.colours = list.map((_, i) => entries[String(i)]);
    }
  }
  c.number(g, 'angle', 'gradient.angle', 0, 360);
  c.number(g, 'dim', 'gradient.dim', 0, GRADIENT_DIM_MAX);
}

function checkButtons(c: Checker, raw: Json): void {
  const b = c.object(raw, 'buttons', 'buttons');
  if (!b) return;
  const known = (g: unknown): boolean => (BUTTON_GROUPS as readonly unknown[]).includes(g);
  const isGroupList = (list: unknown): list is unknown[] =>
    Array.isArray(list) && list.every(known) && new Set(list).size === list.length;
  const groups = BUTTON_GROUPS.map((g) => `"${g}"`).join(', ');
  if (c.has(b, 'glass', 'buttons.glass') && !isGroupList(b.glass)) {
    c.fail(`buttons.glass must be a list of ${groups}, each at most once.`);
  }
  // Optional (ADR-0027). A group can be glass or tinted, not both.
  const { glass, tinted } = b;
  if (
    tinted !== undefined &&
    !(isGroupList(tinted) && !(isGroupList(glass) && tinted.some((g) => glass.includes(g))))
  ) {
    c.fail(`buttons.tinted must be a list of ${groups}, each at most once and none that is also in buttons.glass.`);
  }
  c.number(b, 'clarity', 'buttons.clarity', 0, MENU_CLARITY_MAX);
  c.number(b, 'blur', 'buttons.blur', 0, MENU_BLUR_MAX);
}

/** Returns the ids of the fonts listed, so parts can be checked against them. */
function checkFonts(c: Checker, raw: Json): Set<string> {
  const ids = new Set<string>();
  if (!c.has(raw, 'fonts', 'fonts')) return ids;
  if (!Array.isArray(raw.fonts)) {
    c.fail('fonts must be a list.');
    return ids;
  }
  raw.fonts.forEach((font: unknown, i) => {
    const path = `fonts[${String(i)}]`;
    if (!isObject(font)) {
      c.fail(`${path} must be an object.`);
      return;
    }
    if (c.has(font, 'id', `${path}.id`)) {
      if (typeof font.id === 'string' && SLUG.test(font.id)) {
        if (ids.has(font.id)) c.fail(`${path}.id "${font.id}" is listed twice.`);
        ids.add(font.id);
      } else c.fail(`${path}.id ${show(font.id)} must be lowercase words joined by "-".`);
    }
    if (
      c.has(font, 'family', `${path}.family`) &&
      !(typeof font.family === 'string' && font.family.trim().length > 0 && font.family.length <= 80)
    ) {
      c.fail(`${path}.family must be 1 to 80 characters.`);
    }
    c.oneOf(font, 'source', `${path}.source`, ['bundled', 'windows', 'google', 'upload']);
    if (font.source !== 'windows' || Object.hasOwn(font, 'file')) c.dataPath(font, 'file', `${path}.file`);
    if (!Array.isArray(font.weights) || font.weights.length === 0)
      c.fail(`${path}.weights must list at least one weight.`);
    else
      font.weights.forEach((w: unknown, j) => {
        c.weight(w, `${path}.weights[${String(j)}]`);
      });
  });
  return ids;
}

function checkParts(c: Checker, raw: Json, fontIds: Set<string>): void {
  const parts = c.object(raw, 'parts', 'parts');
  if (!parts) return;
  for (const [id, style] of Object.entries(parts)) {
    const path = `parts.${id}`;
    if (!isPartId(id)) {
      c.fail(`${path} is not a part Morphfy JS Atelier knows.`);
      continue;
    }
    if (!isObject(style)) {
      c.fail(`${path} must be an object.`);
      continue;
    }
    if (Object.hasOwn(style, 'off')) c.boolean(style, 'off', `${path}.off`);
    if (Object.hasOwn(style, 'force')) c.boolean(style, 'force', `${path}.force`);
    if (Object.hasOwn(style, 'font') && !(typeof style.font === 'string' && fontIds.has(style.font))) {
      c.fail(`${path}.font ${show(style.font)} is not one of this theme's fonts.`);
    }
    c.optionalNumber(style, 'size', `${path}.size`, 6, 120);
    if (Object.hasOwn(style, 'weight')) c.weight(style.weight, `${path}.weight`);
    if (Object.hasOwn(style, 'colour')) c.hex(style, 'colour', `${path}.colour`);
    c.optionalNumber(style, 'radius', `${path}.radius`, 0, 999);
    c.optionalNumber(style, 'spacing', `${path}.spacing`, 0, 64);
    if (Object.hasOwn(style, 'border')) {
      const b = c.object(style, 'border', `${path}.border`);
      if (b) {
        c.number(b, 'width', `${path}.border.width`, 0, 16);
        c.hex(b, 'colour', `${path}.border.colour`);
        c.oneOf(b, 'style', `${path}.border.style`, ['solid', 'dashed', 'dotted']);
      }
    }
    if (Object.hasOwn(style, 'shadow')) {
      const s = c.object(style, 'shadow', `${path}.shadow`);
      if (s) {
        c.number(s, 'x', `${path}.shadow.x`, -64, 64);
        c.number(s, 'y', `${path}.shadow.y`, -64, 64);
        c.number(s, 'blur', `${path}.shadow.blur`, 0, 128);
        c.hex(s, 'colour', `${path}.shadow.colour`);
        c.number(s, 'opacity', `${path}.shadow.opacity`, 0, 1);
      }
    }
    if (Object.hasOwn(style, 'glow')) {
      const g = c.object(style, 'glow', `${path}.glow`);
      if (g) {
        c.number(g, 'blur', `${path}.glow.blur`, 0, 128);
        c.hex(g, 'colour', `${path}.glow.colour`);
        c.number(g, 'opacity', `${path}.glow.opacity`, 0, 1);
      }
    }
    if (Object.hasOwn(style, 'from') && !(typeof style.from === 'string' && SLUG.test(style.from))) {
      c.fail(`${path}.from ${show(style.from)} must be a template id.`);
    }
  }
}

function checkIcons(c: Checker, raw: Json): void {
  const icons = c.object(raw, 'icons', 'icons');
  if (!icons) return;
  for (const [id, ref] of Object.entries(icons)) {
    const path = `icons.${id}`;
    if (!isIconId(id)) {
      c.fail(`${path} is not an icon Morphfy JS Atelier knows.`);
      continue;
    }
    if (!isObject(ref)) {
      c.fail(`${path} must be an object.`);
      continue;
    }
    if (c.has(ref, 'asset', `${path}.asset`)) {
      const asset = ref.asset;
      const valid =
        typeof asset === 'string' && (PACK_ASSET.test(asset) || (DATA_PATH.test(asset) && asset.startsWith('assets/')));
      if (!valid)
        c.fail(`${path}.asset ${show(asset)} must be a pack icon like pack:rounded/play or a file under assets/.`);
    }
    c.oneOf(ref, 'mode', `${path}.mode`, ['mask', 'picture']);
  }
}

/**
 * The text written to `themes/<id>.json`: pretty-printed JSON with a final newline. `builtIn` is dropped, because
 * built-in templates are never saved as such (saving one makes an own design).
 *
 * @example
 * await store.write(`${theme.id}.json`, serialiseTheme(theme));
 */
export function serialiseTheme(theme: Theme): string {
  const copy: Partial<Theme> = { ...theme };
  delete copy.builtIn;
  return `${JSON.stringify(copy, null, 2)}\n`;
}
