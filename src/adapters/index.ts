// The one place the UI gets its adapters from (architecture.md, "Test seams"). Inside the desktop app the real ones;
// in a plain browser (the Playwright journeys, `npm run vite:dev`) the in-memory fake, so the UI works without a PC behind it.

import { createFakeAdapters } from './fake';
import { tauriAdapters } from './tauri';
import type { Adapters } from './types';

/** True inside the Tauri window (Tauri puts its bridge on the page before the UI's code runs). */
export function insideTauri(scope: object = globalThis): boolean {
  return '__TAURI_INTERNALS__' in scope;
}

/**
 * The adapters for this run.
 *
 * @example
 * const result = await adapters().detectEnvironment();
 */
export function adapters(scope: object = globalThis): Adapters {
  return insideTauri(scope) ? tauriAdapters : createFakeAdapters();
}

export type { Adapters, AppError, AppErrorKind, Environment, StoredDesign } from './types';
