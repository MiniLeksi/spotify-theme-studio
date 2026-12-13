// What the look-alike needs to draw a whole design: shared by the compare view, the small pictures of saved designs and the
// big preview when the owner is only looking at one.

import type { Theme } from '../engine/theme';
import { previewIcons } from './iconPacks';
import { previewWallpaper } from './previewWallpaper';
import type { PreviewParts } from './SpotifyPreview';

/**
 * @example
 * <SpotifyPreview {...previewProps(theme, photoUri, iconFiles)} testId="design-mini" />
 */
export function previewProps(
  design: Theme,
  /** The design's photo as a data URI, once read. */
  photoUri: string | undefined,
  /** The icon pictures that are files (asset path → data URI). */
  iconFiles: Readonly<Record<string, string>>,
): PreviewParts & { colours: Theme['colours'] } {
  const wallpaper = previewWallpaper(design, photoUri);
  return {
    ...(wallpaper ? { wallpaper } : {}),
    colours: design.colours,
    parts: design.parts,
    fonts: design.fonts,
    icons: previewIcons(design.icons, iconFiles),
    ...(design.menus ? { menus: design.menus } : {}),
    ...(design.hoverLabels ? { hoverLabels: design.hoverLabels } : {}),
    ...(design.buttons ? { buttons: design.buttons } : {}),
    ...(design.gradient ? { gradient: design.gradient } : {}),
  };
}
