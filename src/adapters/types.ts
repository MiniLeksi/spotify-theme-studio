// The adapters' contract: everything the UI can ask of the PC, as plain data in and `Result` out
// (docs/explanation/architecture.md, "Error model"). The UI only ever sees this interface, so tests swap the real one
// (tauri.ts) for the in-memory fake (fake.ts).

import type { SpicetifyFiles } from '../engine/render';
import type { Result } from '../engine/result';
import type { FontRef } from '../engine/theme';

/** The categories of failure the UI knows how to explain (src/ui/messages.ts). Same names as `ErrorKind` in Rust. */
export const APP_ERROR_KINDS = [
  'spicetify-missing',
  'spotify-store-version',
  'spotify-running-locked',
  'apply-failed',
  'file-io',
  'offline',
  'refused',
  'update-failed',
  'installed-only',
  'unknown',
] as const;

export type AppErrorKind = (typeof APP_ERROR_KINDS)[number];

/** A failed request: its category and the technical detail (for the log, not for the owner). */
export interface AppError {
  kind: AppErrorKind;
  detail: string;
}

/** What is installed (src-tauri/src/environment.rs). */
export interface Environment {
  spotify: 'desktop' | 'store' | 'missing';
  spotifyVersion: string | null;
  spicetifyVersion: string | null;
}

/** One saved design as stored on disk: its id and the file's text (parse it with `parseTheme`). */
export interface StoredDesign {
  id: string;
  json: string;
}

/** One Google Fonts search result. */
export interface GoogleFontHit {
  family: string;
  category: string;
  weights: number[];
}

/** The last finished apply: which design, and the Spotify version it was applied to (null when unknown). */
export interface LastApply {
  id: string;
  spotifyVersion: string | null;
}

/** One online icon search result: its id (`set:name`), the set's plain name and its licence. Only open licences are listed. */
export interface IconHit {
  id: string;
  setName: string;
  licence: string;
}

/** A newer version of Morphfy JS Atelier itself that is ready to install. */
export interface UpdateInfo {
  /** For example `0.6.0`. */
  version: string;
}

/** The kinds of picture that can be an icon. */
export type IconFileKind = 'svg' | 'png' | 'webp';

/** Everything the UI can ask of the PC. Every method resolves (never rejects) with a `Result`. */
export interface Adapters {
  /** Which Spotify is installed, and the Spotify and Spicetify versions. */
  detectEnvironment(): Promise<Result<Environment, AppError>>;
  /** Writes the rendered files into Spicetify's theme folder, then applies design `id`. Spotify restarts. */
  applyTheme(id: string, files: SpicetifyFiles): Promise<Result<void, AppError>>;
  /** The last finished apply, or null when nothing was applied yet. A new Spotify version means an update wiped it. */
  readLastApply(): Promise<Result<LastApply | null, AppError>>;
  /** This app's own version, for example `1.0.4`. */
  appVersion(): Promise<Result<string, AppError>>;
  /** Is a newer version of Morphfy JS Atelier published? `null`: this one is the newest. Never installs anything. */
  checkForUpdate(): Promise<Result<UpdateInfo | null, AppError>>;
  /** Downloads and installs the newest version, then reopens the app. Only the owner's click may call this. */
  installUpdate(): Promise<Result<void, AppError>>;
  /** Whether the Morphfy JS Atelier button is in Spotify (ADR-0025). */
  spotifyButtonAdded(): Promise<Result<boolean, AppError>>;
  /** Adds the button to Spotify and starts its waiting helper. Spotify restarts. */
  addSpotifyButton(): Promise<Result<void, AppError>>;
  /** Takes the button out and stops the helper. Spotify restarts. */
  removeSpotifyButton(): Promise<Result<void, AppError>>;
  /** Puts Spotify back to normal. Spotify restarts. */
  restoreSpotify(): Promise<Result<void, AppError>>;
  /** Saves a design's file text (from `serialiseTheme`) under its id. */
  saveDesign(id: string, json: string): Promise<Result<void, AppError>>;
  /** Every saved design, sorted by id. */
  listDesigns(): Promise<Result<StoredDesign[], AppError>>;
  /** Deletes a saved design (already gone is fine). */
  deleteDesign(id: string): Promise<Result<void, AppError>>;
  /** The font families installed in Windows (style variants folded into their family), sorted. */
  listWindowsFonts(): Promise<Result<string[], AppError>>;
  /** Open-source Google fonts whose name contains `query`. Needs the internet the first time (`offline` error). */
  searchGoogleFonts(query: string): Promise<Result<GoogleFontHit[], AppError>>;
  /** Downloads a Google font into the data folder (cached) and returns it as a design font. Refuses non-open licences (`refused`). */
  downloadGoogleFont(family: string, weights: number[]): Promise<Result<FontRef, AppError>>;
  /** A file under `assets/` or `images/` in the data folder as a base64 data URI, for `RenderAssets`. */
  readAsset(path: string): Promise<Result<string, AppError>>;
  /** Saves an icon picture (base64) as `assets/icons/<sha256>.<kind>` and returns that path. Pictures that are not what they say, or too big, are `refused`. */
  saveIconFile(base64: string, kind: IconFileKind): Promise<Result<string, AppError>>;
  /** Open-licence icons whose name matches `query`. Needs the internet (`offline` error). */
  searchIcons(query: string): Promise<Result<IconHit[], AppError>>;
  /** The SVG text of one icon from `searchIcons` (clean it with `sanitiseSvg` before saving). */
  fetchIconSvg(id: string): Promise<Result<string, AppError>>;
  /** Makes Morphfy JS Atelier's own Spotify shortcuts (Desktop, Start menu) with this icon (a square PNG, base64). The owner's own shortcuts are never touched. */
  setShortcutIcon(pngBase64: string): Promise<Result<void, AppError>>;
  /** Removes Morphfy JS Atelier's shortcuts again (the original Spotify shortcuts were never changed). */
  resetShortcutIcon(): Promise<Result<void, AppError>>;
  /** True when Morphfy JS Atelier's own shortcut icon is in place. */
  shortcutIconActive(): Promise<Result<boolean, AppError>>;
  /**
   * Saves a photo the window already shrank to a JPEG (base64, no `data:` prefix) as `images/<sha256>.jpg` and returns that
   * path. The same picture always gives the same path. Anything that is not a JPEG, or is too big, is `refused`.
   */
  saveImage(jpegBase64: string): Promise<Result<string, AppError>>;
}
