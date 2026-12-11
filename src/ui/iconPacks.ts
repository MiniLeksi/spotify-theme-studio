// The built-in icon packs (I-007 U-02). Every pack draws the same 16 pictures (one per catalogue icon) in its own style, so
// the owner can switch Spotify's whole icon set in one click. The drawings are original work made for this project (see
// docs/reference/bundled-assets.md), kept as path data here and turned into SVG text on demand; nothing is downloaded.

import { ICON_IDS, isIconId, type IconId } from '../engine/icons';
import type { Theme } from '../engine/theme';

/** One drawing: parts that are shapes (filled in the Solid pack) and parts that are only lines (never filled). */
interface Drawing {
  shapes?: string;
  lines?: string;
}

/** 24 × 24 drawings. */
const DRAWINGS: Record<IconId, Drawing> = {
  logo: {
    lines:
      'M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18z M7 9.5c3.5-1 7.5-.8 10.5 1 M7.7 13c2.8-.8 6-.6 8.5.9 M8.4 16.2c2.2-.6 4.6-.4 6.5.7',
  },
  play: { shapes: 'M7 4.5v15l12-7.5z' },
  pause: { shapes: 'M6.5 4.5h4v15h-4z M13.5 4.5h4v15h-4z' },
  next: { shapes: 'M6 5l9 7-9 7z', lines: 'M18 5v14' },
  previous: { shapes: 'M18 5l-9 7 9 7z', lines: 'M6 5v14' },
  shuffle: {
    lines:
      'M3 7h3.5c4 0 5 10 9 10H21 M3 17h3.5c1.4 0 2.5-1 3.4-2.4 M13.8 9.6C14.7 8.2 15.8 7 17.5 7H21 M18.5 4.5L21 7l-2.5 2.5 M18.5 14.5L21 17l-2.5 2.5',
  },
  repeat: {
    lines:
      'M4 11V9.5A3.5 3.5 0 0 1 7.5 6H19 M16.5 3.5L19 6l-2.5 2.5 M20 13v1.5a3.5 3.5 0 0 1-3.5 3.5H5 M7.5 20.5L5 18l2.5-2.5',
  },
  heart: { shapes: 'M12 20.5S4 15.8 4 10.3A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 8 2.7c0 5.5-8 10.2-8 10.2z' },
  saved: { lines: 'M5 12.5l4.5 4.5L19 7.5' },
  home: { shapes: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z' },
  search: { lines: 'M10.5 4a6.5 6.5 0 1 0 0 13a6.5 6.5 0 0 0 0-13z M15.5 15.5L21 21' },
  library: { shapes: 'M4 4h3.5v16H4z M9.5 4H13v16H9.5z M15 5.5l3.2-.8 3.8 14.5-3.2.8z' },
  queue: { shapes: 'M17 14v6l5-3z', lines: 'M3 6h13 M3 11h13 M3 16h8' },
  lyrics: {
    shapes: 'M12 3a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3z',
    lines: 'M6 11a6 6 0 0 0 12 0 M12 17v4 M9 21h6',
  },
  volume: { shapes: 'M4 9.5h4l5-4v13l-5-4H4z', lines: 'M16 9a4.5 4.5 0 0 1 0 6 M18.5 6.5a8 8 0 0 1 0 11' },
  'now-playing-view': { shapes: 'M3 5h18v11H3z', lines: 'M8 20h8 M12 16v4' },
};

/** A pack: how every drawing is painted. Widths are in the 24-unit picture. */
interface Style {
  /** Shapes: filled (Solid) or only outlined. */
  fill: boolean;
  width: number;
}

const STYLES = {
  rounded: { fill: false, width: 1.75 },
  bold: { fill: false, width: 3 },
  solid: { fill: true, width: 1.6 },
} as const satisfies Record<string, Style>;

export type PackId = keyof typeof STYLES;

/** The packs the owner can pick, with the name shown on screen. */
export const ICON_PACKS: readonly { id: PackId; name: string; blurb: string }[] = [
  { id: 'rounded', name: 'Rounded', blurb: 'Thin, soft outlines.' },
  { id: 'bold', name: 'Bold', blurb: 'Thick, chunky lines.' },
  { id: 'solid', name: 'Solid', blurb: 'Filled shapes.' },
];

const isPackId = (id: string): id is PackId => Object.hasOwn(STYLES, id);

/**
 * The SVG text of one pack icon.
 *
 * @example
 * packSvg('solid', 'play'); // '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" …'
 */
export function packSvg(pack: PackId, icon: IconId): string {
  const style = STYLES[pack];
  const { shapes, lines } = DRAWINGS[icon];
  const paint = `stroke="#000" stroke-width="${String(style.width)}" stroke-linecap="round" stroke-linejoin="round"`;
  const parts = [
    shapes === undefined ? '' : `<path d="${shapes}" fill="${style.fill ? '#000' : 'none'}" ${paint}/>`,
    lines === undefined ? '' : `<path d="${lines}" fill="none" ${paint}/>`,
  ];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">${parts.join('')}</svg>`;
}

/** SVG text as a base64 data URI (what the renderer accepts). The drawings are plain ASCII. */
export function svgDataUri(svg: string): string {
  return `data:image/svg+xml;base64,${btoa(svg)}`;
}

/** One pack icon as a data URI. */
export function iconDataUri(pack: PackId, icon: IconId): string {
  return svgDataUri(packSvg(pack, icon));
}

/** Every icon of a pack, set as a stencil that takes Spotify's own button colours. */
export function iconsFromPack(pack: PackId): Theme['icons'] {
  return Object.fromEntries(ICON_IDS.map((id) => [id, { asset: `pack:${pack}/${id}`, mode: 'mask' as const }]));
}

/**
 * Reads `pack:<pack>/<icon>`; anything else (a file under assets/, an unknown pack or icon) is `undefined`.
 *
 * @example
 * parsePackAsset('pack:bold/heart'); // { pack: 'bold', icon: 'heart' }
 */
export function parsePackAsset(asset: string): { pack: PackId; icon: IconId } | undefined {
  const match = /^pack:([a-z0-9-]+)\/([a-z0-9-]+)$/.exec(asset);
  const [, pack, icon] = match ?? [];
  return pack !== undefined && icon !== undefined && isPackId(pack) && isIconId(icon) ? { pack, icon } : undefined;
}

/** One icon as the look-alike draws it: the picture and how it is painted (as in Spotify: a stencil, or as it is). */
export interface PreviewIcon {
  uri: string;
  mode: 'mask' | 'picture';
}

/** The chosen icons the look-alike can draw. */
export type PreviewIcons = Partial<Record<IconId, PreviewIcon>>;

/**
 * The pictures the look-alike needs for a design's icons: pack icons are drawn right away, own pictures once their file has
 * been read (`files` maps the asset path to its data URI). An icon whose file is not read yet is left out, so the look-alike
 * shows the stand-in for a moment instead of waiting.
 *
 * @example
 * previewIcons({ play: { asset: 'pack:bold/play', mode: 'mask' } }, {}).play?.mode; // 'mask'
 */
export function previewIcons(icons: Theme['icons'], files: Readonly<Record<string, string>>): PreviewIcons {
  const shown: PreviewIcons = {};
  for (const id of ICON_IDS) {
    const ref = icons[id];
    if (!ref) continue;
    const pack = parsePackAsset(ref.asset);
    const uri = pack ? iconDataUri(pack.pack, pack.icon) : files[ref.asset];
    if (uri !== undefined) shown[id] = { uri, mode: ref.mode };
  }
  return shown;
}
