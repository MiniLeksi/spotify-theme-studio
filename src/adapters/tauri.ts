// The real adapters: thin wrappers over the Rust commands in src-tauri/src/commands.rs. The only file in the UI side
// that talks to Tauri (architecture.md: src/ui never calls Tauri directly).

import { getVersion } from '@tauri-apps/api/app';
import { invoke } from '@tauri-apps/api/core';
import { err, ok, type Result } from '../engine/result';
import type { FontRef } from '../engine/theme';
import {
  APP_ERROR_KINDS,
  type Adapters,
  type AppError,
  type Environment,
  type GoogleFontHit,
  type IconHit,
  type LastApply,
  type StoredDesign,
  type UpdateInfo,
} from './types';

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;

/**
 * Turns whatever a rejected `invoke` gave into an `AppError`. The Rust commands reject with `{ kind, detail }`; anything
 * else (Tauri itself failing, a command that doesn't exist) becomes `unknown` with its text kept.
 *
 * @example
 * toAppError({ kind: 'apply-failed', detail: 'exit code 1' }); // the same object
 * toAppError(new Error('command not found')); // { kind: 'unknown', detail: 'command not found' }
 */
export function toAppError(error: unknown): AppError {
  if (
    isObject(error) &&
    typeof error.detail === 'string' &&
    (APP_ERROR_KINDS as readonly unknown[]).includes(error.kind)
  ) {
    return { kind: error.kind as AppError['kind'], detail: error.detail };
  }
  const detail = error instanceof Error ? error.message : typeof error === 'string' ? error : JSON.stringify(error);
  return { kind: 'unknown', detail };
}

/** Calls one Rust command; never throws. */
async function call<T>(command: string, args?: Record<string, unknown>): Promise<Result<T, AppError>> {
  try {
    return ok(await invoke<T>(command, args));
  } catch (error) {
    return err(toAppError(error));
  }
}

/** The adapters backed by the Rust shell. Argument names are camelCase; Tauri maps them to the Rust snake_case. */
export const tauriAdapters: Adapters = {
  detectEnvironment: () => call<Environment>('detect_environment'),
  async applyTheme(id, files) {
    const written = await call<null>('write_theme_files', { id, colorIni: files.colorIni, userCss: files.userCss });
    if (!written.ok) return written;
    return mapVoid(await call<null>('spicetify_apply', { id }));
  },
  readLastApply: async () => {
    const read = await call<(LastApply & { appliedAt?: number }) | null>('read_last_apply');
    if (!read.ok || read.value === null) return read.ok ? ok(null) : read;
    return ok({ id: read.value.id, spotifyVersion: read.value.spotifyVersion });
  },
  restoreSpotify: async () => mapVoid(await call<null>('spicetify_restore')),
  saveDesign: async (id, json) => mapVoid(await call<null>('save_theme', { id, json })),
  listDesigns: () => call<StoredDesign[]>('list_themes'),
  deleteDesign: async (id) => mapVoid(await call<null>('delete_theme', { id })),
  listWindowsFonts: () => call<string[]>('list_windows_fonts'),
  searchGoogleFonts: (query) => call<GoogleFontHit[]>('search_google_fonts', { query }),
  downloadGoogleFont: (family, weights) => call<FontRef>('download_google_font', { family, weights }),
  readAsset: (path) => call<string>('read_asset', { path }),
  saveIconFile: (base64, kind) => call<string>('save_icon_file', { base64, kind }),
  searchIcons: (query) => call<IconHit[]>('search_icons', { query }),
  fetchIconSvg: (id) => call<string>('fetch_icon_svg', { id }),
  spotifyButtonAdded: () => call<boolean>('spotify_button_status'),
  addSpotifyButton: async () => mapVoid(await call<null>('add_spotify_button')),
  removeSpotifyButton: async () => mapVoid(await call<null>('remove_spotify_button')),
  setShortcutIcon: async (pngBase64) => mapVoid(await call<null>('set_shortcut_icon', { pngBase64 })),
  resetShortcutIcon: async () => mapVoid(await call<null>('reset_shortcut_icon')),
  shortcutIconActive: () => call<boolean>('shortcut_icon_active'),
  appVersion: async () => {
    try {
      return ok(await getVersion());
    } catch (error) {
      return err(toAppError(error));
    }
  },
  checkForUpdate: () => call<UpdateInfo | null>('check_for_update'),
  installUpdate: async () => mapVoid(await call<null>('install_update')),
  saveImage: (jpegBase64) => call<string>('save_image', { jpegBase64 }),
};

/** Rust's `()` arrives as `null`; the contract says `void`. */
function mapVoid(result: Result<null, AppError>): Result<void, AppError> {
  return result.ok ? ok(undefined) : result;
}
