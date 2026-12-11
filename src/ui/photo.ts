// Photo designs (I-004 U-03, U-04): checking a picked file, and turning a photo's palette plus the owner's wallpaper
// choices into a design. Pure: the canvas work (shrinking, reading pixels) lives in photoCanvas.ts.

import type { Mode } from '../engine/contrast';
import { schemeFromPhoto, type Swatch } from '../engine/extract';
import { SCHEMA_VERSION, type Theme } from '../engine/theme';
import { enforceWallpaperReadability, WALLPAPER_DEFAULTS, type WallpaperLook } from '../engine/wallpaper';

/** The biggest file the owner may pick. */
export const MAX_PHOTO_BYTES = 30 * 1024 * 1024;

/** What is wrong with a picked file, in words the screen turns into a sentence. */
export type PhotoProblem = 'type' | 'size' | 'unreadable';

const EXTENSIONS = /\.(jpe?g|png|webp)$/i;

/**
 * Whether a picked file can be used: a JPEG, PNG or WebP picture of at most 30 MB. `undefined` means fine.
 *
 * @example
 * checkPhotoFile({ type: 'image/gif', size: 10 }); // 'type'
 */
export function checkPhotoFile(file: { type: string; size: number; name?: string }): PhotoProblem | undefined {
  const typeOk =
    file.type === '' ? EXTENSIONS.test(file.name ?? '') : ['image/jpeg', 'image/png', 'image/webp'].includes(file.type);
  if (!typeOk) return 'type';
  if (file.size === 0) return 'unreadable';
  return file.size > MAX_PHOTO_BYTES ? 'size' : undefined;
}

/** A picture ready to use: the small pixel sample for the palette and the JPEG that goes behind Spotify. */
export interface LoadedPhoto {
  /** 8 hex characters from the picture itself, used in the design's id. */
  key: string;
  /** RGBA pixels of a small copy (about 128 px), for `extractPalette`. */
  pixels: Uint8ClampedArray;
  width: number;
  height: number;
  /** The wallpaper JPEG (at most 1920 px, kept small), base64 without the `data:` prefix. */
  jpegBase64: string;
  /** The same JPEG as a data URI, for the preview. */
  dataUri: string;
}

export type PhotoResult = { ok: true; photo: LoadedPhoto } | { ok: false; problem: PhotoProblem };

/** How the window reads pictures. The real one uses a canvas (photoCanvas.ts); tests hand in a fake. */
export interface PhotoReader {
  /** Reads a picked or dropped file. */
  read(file: File): Promise<PhotoResult>;
  /** Reads a picture that was saved earlier (a data URI from `readAsset`). */
  fromDataUri(uri: string): Promise<PhotoResult>;
}

/**
 * A short fingerprint of a picture's text (FNV-1a), only to tell pictures apart in design ids. Not a security hash:
 * the saved file's own name is made by Rust from a SHA-256.
 *
 * @example
 * photoKey('/9j/4AAQ'); // 'a3f1c2d4'
 */
export function photoKey(text: string): string {
  let h = 2166136261;
  for (let i = 0; i < text.length; i += 1) h = Math.imul(h ^ text.charCodeAt(i), 16777619) >>> 0;
  return h.toString(16).padStart(8, '0');
}

/** What the owner chose on the Photo screen besides the picture. */
export interface PhotoSettings {
  /** The swatch clicked as the accent; `undefined` lets the engine pick the most vivid one. */
  accentIndex?: number;
  wallpaperOn: boolean;
  look: WallpaperLook;
}

export const DEFAULT_PHOTO_SETTINGS: PhotoSettings = { wallpaperOn: false, look: { ...WALLPAPER_DEFAULTS } };

/** Stands in for the saved file's path until the picture is saved (at Apply or Save design). */
export const PENDING_IMAGE = 'images/pending.jpg';

/**
 * The design for a photo. Order, as the contract says: swatches → scheme → (wallpaper on) rule C6 → the darkening it
 * actually needs. `dim` is what the slider must show: never below the owner's value, raised only when the photo needs it.
 *
 * @example
 * photoDesign('a3f1c2d4', swatches, 'dark', DEFAULT_PHOTO_SETTINGS, now).theme.id; // 'photo-a3f1c2d4-a2-da00'
 */
export function photoDesign(
  key: string,
  swatches: readonly Swatch[],
  mode: Mode,
  settings: PhotoSettings,
  now: string,
): { theme: Theme; dim: number; notes: string[] } {
  const scheme = schemeFromPhoto(swatches, {
    mode,
    fill: mode === 'dark' ? 'deep' : 'light',
    ...(settings.accentIndex === undefined ? {} : { accentIndex: settings.accentIndex }),
  });
  const fix = settings.wallpaperOn
    ? enforceWallpaperReadability(
        scheme.colours,
        mode,
        settings.look,
        swatches.map((s) => s.hex),
      )
    : undefined;
  const dim = fix?.dim ?? settings.look.dim;
  const notes = fix?.notes ?? [];
  const theme: Theme = {
    schemaVersion: SCHEMA_VERSION,
    id: `photo-${key}-a${String(scheme.accentIndex)}-${mode === 'dark' ? 'da00' : 'f100'}`,
    name: `Photo ${key.slice(0, 4)} (${mode})`,
    source: { kind: 'photo', image: PENDING_IMAGE, accentIndex: scheme.accentIndex },
    mode,
    colours: fix?.colours ?? scheme.colours,
    wallpaper: {
      enabled: settings.wallpaperOn,
      image: PENDING_IMAGE,
      blur: settings.look.blur,
      dim,
      filter: settings.look.filter,
      grain: settings.look.grain,
    },
    parts: {},
    fonts: [],
    icons: {},
    adjustments: [...scheme.adjustments.map((a) => a.note), ...notes],
    createdAt: now,
    updatedAt: now,
  };
  return { theme, dim, notes };
}

/** The design pointing at the saved picture (`images/<sha256>.jpg`) instead of the placeholder. */
export function withImage(theme: Theme, path: string): Theme {
  return {
    ...theme,
    source: theme.source.kind === 'photo' ? { ...theme.source, image: path } : theme.source,
    ...(theme.wallpaper ? { wallpaper: { ...theme.wallpaper, image: path } } : {}),
  };
}
