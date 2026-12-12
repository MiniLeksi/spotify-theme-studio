// The wallpaper a preview draws for a design: the picked photo, with the design's own blur, shade and filter. Shared by the
// single preview and the compare view so the picture never drops out while the owner is changing things.

import type { Theme } from '../engine/theme';
import type { PreviewWallpaper } from './SpotifyPreview';

/**
 * @example
 * previewWallpaper(design, photo.dataUri)?.blur; // 16
 */
export function previewWallpaper(design: Theme, uri: string | undefined): PreviewWallpaper | undefined {
  const w = design.wallpaper;
  if (uri === undefined || !w?.enabled) return undefined;
  return { uri, blur: w.blur, dim: w.dim, filter: w.filter, grain: w.grain };
}
