// Ready-made designs (I-003 U-01): eight full starting looks, each a complete `Theme` (colours, fonts, part shapes).
// Colours are built by the engine from an accent and a surface colour, so readability is guaranteed by the same code as
// every other design; a test asserts each one needs zero adjustments. Built-ins are never written to disk (`builtIn`).

import { BUNDLED_FONTS } from './fonts';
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
