// Ready-made designs (I-003 U-01): full starting looks, each a complete `Theme` (colours, fonts, part shapes). The last
// six come from colour palettes the owner sent (2026-12-12) and bring a background gradient (ADR-0024).
// Colours are built by the engine from an accent and a surface colour, so readability is guaranteed by the same code as
// every other design; a test asserts each one needs zero adjustments. Built-ins are never written to disk (`builtIn`).

import { BUNDLED_FONTS } from './fonts';
import type { Gradient } from './gradient';
import type { Fill } from './scheme';
import { schemeFromColours } from './scheme';
import { SCHEMA_VERSION, type FontRef, type Theme } from './theme';
import type { Mode } from './contrast';

interface Spec {
  id: string;
  name: string;
  accent: string;
  surface: string;
  mode: Mode;
  fill: Fill;
  /** Bundled font ids this template uses. */
  fonts: string[];
  parts: Theme['parts'];
  gradient?: Gradient;
}

const WHEN = '2026-12-11T00:00:00.000Z';

const bundled = (id: string): FontRef => {
  const found = BUNDLED_FONTS.find((f) => f.id === id);
  if (!found) throw new Error(`template names an unknown bundled font: ${id}`);
  return { id: found.id, family: found.family, source: 'bundled', file: found.file, weights: found.weights };
};

const SPECS: readonly Spec[] = [
  {
    id: 'midnight-0a01',
    name: 'Midnight',
    accent: '#7c8cff',
    surface: '#101830',
    mode: 'dark',
    fill: 'deep',
    fonts: ['space-grotesk'],
    parts: {
      'big-headings': { font: 'space-grotesk', weight: 700 },
      headings: { font: 'space-grotesk', weight: 700 },
      chips: { radius: 8 },
    },
  },
  {
    id: 'ember-0a02',
    name: 'Ember',
    accent: '#ff7a1a',
    surface: '#2a1208',
    mode: 'dark',
    fill: 'rich',
    fonts: ['bebas-neue'],
    parts: {
      'big-headings': { font: 'bebas-neue', weight: 400 },
      headings: { font: 'bebas-neue', weight: 400 },
      cards: { radius: 6 },
    },
  },
  {
    id: 'moss-0a03',
    name: 'Moss',
    accent: '#7fb069',
    surface: '#11200f',
    mode: 'dark',
    fill: 'deep',
    fonts: ['lora'],
    parts: {
      'big-headings': { font: 'lora', weight: 700 },
      headings: { font: 'lora', weight: 700 },
      'song-titles': { font: 'lora', weight: 500 },
    },
  },
  {
    id: 'sakura-0a04',
    name: 'Sakura',
    accent: '#ff8fb1',
    surface: '#2a1520',
    mode: 'dark',
    fill: 'rich',
    fonts: ['playfair-display'],
    parts: {
      'big-headings': { font: 'playfair-display', weight: 800 },
      headings: { font: 'playfair-display', weight: 700 },
      cards: { radius: 24 },
      chips: { radius: 999 },
    },
  },
  {
    id: 'ocean-0a05',
    name: 'Ocean',
    accent: '#2bb3c0',
    surface: '#08222b',
    mode: 'dark',
    fill: 'deep',
    fonts: ['outfit'],
    parts: {
      'big-headings': { font: 'outfit', weight: 700 },
      headings: { font: 'outfit', weight: 600 },
      panels: { radius: 18 },
    },
  },
  {
    id: 'lilac-0a06',
    name: 'Lilac',
    accent: '#b69cff',
    surface: '#1d1530',
    mode: 'dark',
    fill: 'rich',
    fonts: ['fraunces'],
    parts: {
      'big-headings': { font: 'fraunces', weight: 800 },
      headings: { font: 'fraunces', weight: 700 },
      chips: { radius: 999 },
    },
  },
  {
    id: 'graphite-0a07',
    name: 'Graphite',
    accent: '#cfd3d8',
    surface: '#1b1d20',
    mode: 'dark',
    fill: 'deep',
    fonts: ['space-mono'],
    parts: {
      'big-headings': { font: 'space-mono', weight: 700 },
      headings: { font: 'space-mono', weight: 700 },
      cards: { radius: 0 },
      chips: { radius: 0 },
      panels: { radius: 0 },
    },
  },
  {
    id: 'paper-light-0a08',
    name: 'Paper light',
    accent: '#b4472f',
    surface: '#f3ead8',
    mode: 'light',
    fill: 'light',
    fonts: ['lora'],
    parts: {
      'big-headings': { font: 'lora', weight: 700 },
      headings: { font: 'lora', weight: 700 },
      cards: { radius: 10 },
    },
  },
  {
    id: 'tokyo-night-0a09',
    name: 'Tokyo Night',
    accent: '#ff7ee3',
    surface: '#130f40',
    mode: 'dark',
    fill: 'deep',
    fonts: ['sora'],
    parts: {
      'big-headings': { font: 'sora', weight: 700 },
      headings: { font: 'sora', weight: 600 },
      cards: { radius: 18 },
      chips: { radius: 999 },
    },
    gradient: { colours: ['#130f40', '#5b2a86', '#c724b1'], angle: 160, dim: 0.2 },
  },
  {
    id: 'circuito-0a0a',
    name: 'Circuito',
    accent: '#22d3c5',
    surface: '#042a4a',
    mode: 'dark',
    fill: 'deep',
    fonts: ['space-grotesk'],
    parts: {
      'big-headings': { font: 'space-grotesk', weight: 700 },
      headings: { font: 'space-grotesk', weight: 600 },
      cards: { radius: 12 },
      chips: { radius: 999 },
    },
    gradient: { colours: ['#042a4a', '#0e7c86', '#22d3c5'], angle: 150, dim: 0.2 },
  },
  {
    id: 'sunset-0a0b',
    name: 'Sunset',
    accent: '#f39f5a',
    surface: '#1d1a39',
    mode: 'dark',
    fill: 'deep',
    fonts: ['fraunces'],
    parts: {
      'big-headings': { font: 'fraunces', weight: 800 },
      headings: { font: 'fraunces', weight: 700 },
      cards: { radius: 20 },
      chips: { radius: 999 },
    },
    gradient: { colours: ['#1d1a39', '#662549', '#ae445a', '#f39f5a'], angle: 180, dim: 0.2 },
  },
  {
    id: 'blue-hour-0a0c',
    name: 'Blue Hour',
    accent: '#c38eb4',
    surface: '#0f1d2f',
    mode: 'dark',
    fill: 'deep',
    fonts: ['manrope'],
    parts: {
      'big-headings': { font: 'manrope', weight: 800 },
      headings: { font: 'manrope', weight: 700 },
      cards: { radius: 24 },
      chips: { radius: 999 },
    },
    gradient: { colours: ['#0f1d2f', '#26425a', '#86a8cf', '#c38eb4'], angle: 180, dim: 0.2 },
  },
  {
    id: 'frost-0a0d',
    name: 'Frost',
    accent: '#3e5ba3',
    surface: '#dae8fb',
    mode: 'light',
    fill: 'light',
    fonts: ['dm-sans'],
    parts: {
      'big-headings': { font: 'dm-sans', weight: 700 },
      headings: { font: 'dm-sans', weight: 700 },
      cards: { radius: 16 },
      chips: { radius: 999 },
    },
    gradient: { colours: ['#dae8fb', '#f2d2ff', '#75cbd1'], angle: 150, dim: 0.2 },
  },
  {
    id: 'jellyfish-0a0e',
    name: 'Jellyfish',
    accent: '#e65a98',
    surface: '#13002a',
    mode: 'dark',
    fill: 'deep',
    fonts: ['outfit'],
    parts: {
      'big-headings': { font: 'outfit', weight: 800 },
      headings: { font: 'outfit', weight: 700 },
      cards: { radius: 14 },
      chips: { radius: 999 },
    },
    gradient: { colours: ['#13002a', '#3a1e67', '#38518e', '#d3197e'], angle: 165, dim: 0.2 },
  },
];

function build(spec: Spec): Theme {
  const scheme = schemeFromColours({ accent: spec.accent, surface: spec.surface }, spec.mode, spec.fill);
  return {
    schemaVersion: SCHEMA_VERSION,
    id: spec.id,
    name: spec.name,
    builtIn: true,
    source: { kind: 'template', templateId: spec.id, seed: spec.accent },
    mode: spec.mode,
    colours: scheme.colours,
    parts: spec.parts,
    ...(spec.gradient ? { gradient: spec.gradient } : {}),
    fonts: spec.fonts.map(bundled),
    icons: {},
    adjustments: scheme.adjustments.map((a) => a.note),
    createdAt: WHEN,
    updatedAt: WHEN,
  };
}

/**
 * The built-in templates, in the order the gallery shows them.
 *
 * @example
 * TEMPLATES[0]?.name; // 'Midnight'
 */
export const TEMPLATES: readonly Theme[] = SPECS.map(build);

/**
 * One template by id, or `undefined`.
 *
 * @example
 * templateById('midnight-0a01')?.name; // 'Midnight'
 */
export function templateById(id: string): Theme | undefined {
  return TEMPLATES.find((t) => t.id === id);
}
