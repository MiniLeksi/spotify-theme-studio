// The adapters' contract: everything the UI can ask of the PC, as plain data in and `Result` out
// (docs/explanation/architecture.md, "Error model"). The UI only ever sees this interface, so tests swap the real one
// (tauri.ts) for the in-memory fake (fake.ts).

import type { SpicetifyFiles } from '../engine/render';
import type { Result } from '../engine/result';

/** The categories of failure the UI knows how to explain (src/ui/messages.ts). Same names as `ErrorKind` in Rust. */
export const APP_ERROR_KINDS = [
  'spicetify-missing',
  'spotify-store-version',
  'spotify-running-locked',
  'apply-failed',
  'file-io',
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

/** Everything the UI can ask of the PC. Every method resolves (never rejects) with a `Result`. */
export interface Adapters {
  /** Which Spotify is installed, and the Spotify and Spicetify versions. */
  detectEnvironment(): Promise<Result<Environment, AppError>>;
  /** Writes the rendered files into Spicetify's theme folder, then applies design `id`. Spotify restarts. */
  applyTheme(id: string, files: SpicetifyFiles): Promise<Result<void, AppError>>;
  /** Puts Spotify back to normal. Spotify restarts. */
  restoreSpotify(): Promise<Result<void, AppError>>;
  /** Saves a design's file text (from `serialiseTheme`) under its id. */
  saveDesign(id: string, json: string): Promise<Result<void, AppError>>;
  /** Every saved design, sorted by id. */
  listDesigns(): Promise<Result<StoredDesign[], AppError>>;
  /** Deletes a saved design (already gone is fine). */
  deleteDesign(id: string): Promise<Result<void, AppError>>;
}
