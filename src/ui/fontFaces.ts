// The preview is drawn by the window itself, so a bundled or downloaded font has to be loaded into the window too
// (Spotify gets its own copy inside user.css). This builds the @font-face rules from the fonts' data URIs.

import { cssFontName } from '../engine/fonts';
import type { FontRef } from '../engine/theme';

/**
 * @font-face CSS for the fonts whose files have been read (`files`: font id → data URI). Fonts without a file (Windows
 * fonts, or ones still loading) are skipped; the browser then falls back to the next font in the list.
 *
 * @example
 * previewFontFaces([inter], { inter: 'data:font/woff2;base64,AAAA' }); // '@font-face { font-family: "Inter"; … }'
 */
export function previewFontFaces(fonts: readonly FontRef[], files: Readonly<Record<string, string>>): string {
  return fonts
    .flatMap((font) => {
      const uri = files[font.id];
      if (
        font.source === 'windows' ||
        uri === undefined ||
        !/^data:font\/woff2;base64,[A-Za-z0-9+/]+={0,2}$/.test(uri)
      ) {
        return [];
      }
      const low = Math.min(...font.weights);
      const high = Math.max(...font.weights);
      return [
        `@font-face { font-family: ${cssFontName(font.family)}; src: url("${uri}") format("woff2"); font-weight: ${String(low)} ${String(high)}; }`,
      ];
    })
    .join('\n');
}
