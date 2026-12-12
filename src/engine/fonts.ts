// Fonts (I-006 U-02): the starter fonts shipped with Morphfy JS Atelier, and the @font-face block for the fonts a design uses.
// Fonts are embedded as data URIs (Spotify needs no file access, like the wallpaper). Windows fonts are used by name.

import { PART_CATALOGUE, PART_IDS } from './parts';
import type { FontRef, Theme } from './theme';

/** A font that ships with Morphfy JS Atelier. Its file is `assets/fonts/<id>.woff2` in the app's data folder. */
export interface BundledFont {
  id: string;
  family: string;
  group: 'sans' | 'serif' | 'mono' | 'display';
  /** Weights the shipped file provides (variable fonts: every hundred in their range). */
  weights: number[];
  /** SPDX id. Only licences that allow redistribution are accepted (test). */
  licence: 'OFL-1.1' | 'Apache-2.0';
  file: string;
}

const range = (from: number, to: number) => Array.from({ length: (to - from) / 100 + 1 }, (_, i) => from + i * 100);
const font = (id: string, family: string, group: BundledFont['group'], weights: number[]): BundledFont => ({
  id,
  family,
  group,
  weights,
  licence: 'OFL-1.1',
  file: `assets/fonts/${id}.woff2`,
});

/**
 * The starter fonts: free fonts from Google Fonts, all under the SIL Open Font License 1.1 `[prior]`. The licence of each is
 * re-checked against the licence file that comes with it when the files are downloaded (docs/reference/bundled-assets.md).
 *
 * @example
 * BUNDLED_FONTS.find((f) => f.id === 'inter')?.weights; // [100, 200, … 900]
 */
export const BUNDLED_FONTS: readonly BundledFont[] = [
  font('inter', 'Inter', 'sans', range(100, 900)),
  font('manrope', 'Manrope', 'sans', range(200, 800)),
  font('dm-sans', 'DM Sans', 'sans', range(100, 900)),
  font('plus-jakarta-sans', 'Plus Jakarta Sans', 'sans', range(200, 800)),
  font('space-grotesk', 'Space Grotesk', 'sans', range(300, 700)),
  font('outfit', 'Outfit', 'sans', range(100, 900)),
  font('sora', 'Sora', 'sans', range(100, 800)),
  font('work-sans', 'Work Sans', 'sans', range(100, 900)),
  font('nunito', 'Nunito', 'sans', range(200, 900)),
  font('rubik', 'Rubik', 'sans', range(300, 900)),
  font('archivo', 'Archivo', 'sans', range(100, 900)),
  font('ibm-plex-sans', 'IBM Plex Sans', 'sans', range(100, 700)),
  font('fraunces', 'Fraunces', 'serif', range(100, 900)),
  font('playfair-display', 'Playfair Display', 'serif', range(400, 900)),
  font('lora', 'Lora', 'serif', range(400, 700)),
  font('dm-serif-display', 'DM Serif Display', 'serif', [400]),
  font('jetbrains-mono', 'JetBrains Mono', 'mono', range(100, 800)),
  font('space-mono', 'Space Mono', 'mono', [400, 700]),
  font('ibm-plex-mono', 'IBM Plex Mono', 'mono', range(100, 700)),
  font('bebas-neue', 'Bebas Neue', 'display', [400]),
];

/**
 * A font name inside a CSS string, wherever a design names a font. Real font names use letters, digits, spaces and a
 * few marks (`Noto Sans JP`, `M+ 1p`), so everything else is dropped: no quote, brace or semicolon can reach the CSS.
 * Escaping stays as a second guard.
 *
 * @example
 * cssFontName('Noto Sans JP'); // '"Noto Sans JP"'
 */
export function cssFontName(text: string): string {
  const safe = text.replace(/[^\p{L}\p{N} _.'+&-]/gu, '').trim();
  return `"${safe.replace(/[\\"]/g, '\\$&')}"`;
}

/** Only plain base64 font files: anything else could close the url("…") and add its own CSS. */
const FONT_DATA_URI = /^data:font\/(woff2|woff|ttf|otf);base64,[A-Za-z0-9+/]+={0,2}$/;
const FORMATS = new Map([
  ['woff2', 'woff2'],
  ['woff', 'woff'],
  ['ttf', 'truetype'],
  ['otf', 'opentype'],
]);

/** The fonts a design really uses: referenced by a part that is on and allowed to change its font. */
export function usedFonts(theme: Theme): FontRef[] {
  const ids = new Set(
    PART_IDS.filter((id) => theme.parts[id]?.off !== true && PART_CATALOGUE[id].allows.includes('font')).flatMap(
      (id) => theme.parts[id]?.font ?? [],
    ),
  );
  return theme.fonts.filter((f) => ids.has(f.id));
}

/**
 * The @font-face rules for the fonts a design uses, embedded from `files` (font id → data URI, read by the adapter).
 * Windows fonts and unused fonts are skipped, so only what is needed counts towards Spotify's size limit.
 *
 * @example
 * renderFontFaces(theme, { inter: 'data:font/woff2;base64,…' });
 */
export function renderFontFaces(theme: Theme, files: Readonly<Record<string, string>> = {}): string {
  const faces = usedFonts(theme)
    .filter((f) => f.source !== 'windows')
    .map((f) => {
      const uri = files[f.id];
      if (uri === undefined) throw new RangeError(`The font "${f.family}" is used but its file was not provided.`);
      const format = FORMATS.get(FONT_DATA_URI.exec(uri)?.[1] ?? '');
      if (format === undefined) {
        throw new RangeError(`The font "${f.family}" must be a base64 WOFF2, WOFF, TTF or OTF data URI.`);
      }
      const low = Math.min(...f.weights);
      const high = Math.max(...f.weights);
      return [
        '@font-face {',
        `  font-family: ${cssFontName(f.family)};`,
        `  src: url("${uri}") format("${format}");`,
        `  font-weight: ${low === high ? String(low) : `${String(low)} ${String(high)}`};`,
        // Block (not swap): text appears once, in the chosen font, instead of jumping from Spotify's font to it.
        '  font-display: block;',
        '}',
      ].join('\n');
    });
  if (faces.length === 0) return '';
  return `\n/* 9. Fonts (I-006 U-02): only the fonts this design uses, embedded so Spotify needs no file access. */\n${faces.join('\n')}\n`;
}
