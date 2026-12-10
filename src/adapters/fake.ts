// In-memory adapters for UI tests and the Playwright journeys (architecture.md, "Test seams"): no PC, no Spotify.
// A test can script failures and read back what the UI asked for.

import type { SpicetifyFiles } from '../engine/render';
import { err, ok, type Result } from '../engine/result';
import type { Adapters, AppError, Environment, StoredDesign } from './types';

/** One request the UI made, in order. */
export type FakeCall =
  | { method: 'detectEnvironment' }
  | { method: 'applyTheme'; id: string; files: SpicetifyFiles }
  | { method: 'restoreSpotify' }
  | { method: 'saveDesign'; id: string; json: string }
  | { method: 'listDesigns' }
  | { method: 'deleteDesign'; id: string };

/** The fake, with its controls. */
export interface FakeAdapters extends Adapters {
  /** Every request so far. */
  readonly calls: FakeCall[];
  /** Makes the next requests of `method` fail with `error` (until `succeed` is called). */
  fail(method: FakeCall['method'], error: AppError): void;
  /** Makes `method` succeed again. */
  succeed(method: FakeCall['method']): void;
}

/** A healthy PC: desktop Spotify 1.3.13 with Spicetify 2.46.7 (the owner's, 2026-12-10). */
export const HEALTHY_ENVIRONMENT: Environment = {
  spotify: 'desktop',
  spotifyVersion: '1.3.13.2972.g6a2b09af',
  spicetifyVersion: '2.46.7',
};

/**
 * Fresh fake adapters. Saved designs live in a Map for the fake's lifetime.
 *
 * @example
 * const fake = createFakeAdapters();
 * fake.fail('applyTheme', { kind: 'apply-failed', detail: 'error: Spotify version not supported' });
 */
export function createFakeAdapters(environment: Environment = HEALTHY_ENVIRONMENT): FakeAdapters {
  const calls: FakeCall[] = [];
  const failures = new Map<FakeCall['method'], AppError>();
  const designs = new Map<string, string>();
  const answer = <T>(call: FakeCall, value: () => T): Promise<Result<T, AppError>> => {
    calls.push(call);
    const failure = failures.get(call.method);
    return Promise.resolve(failure ? err(failure) : ok(value()));
  };
  return {
    calls,
    fail: (method, error) => failures.set(method, error),
    succeed: (method) => failures.delete(method),
    detectEnvironment: () => answer({ method: 'detectEnvironment' }, () => environment),
    applyTheme: (id, files) => answer({ method: 'applyTheme', id, files }, () => undefined),
    restoreSpotify: () => answer({ method: 'restoreSpotify' }, () => undefined),
    saveDesign: (id, json) => answer({ method: 'saveDesign', id, json }, () => void designs.set(id, json)),
    listDesigns: () =>
      answer({ method: 'listDesigns' }, (): StoredDesign[] =>
        [...designs].map(([id, json]) => ({ id, json })).sort((a, b) => a.id.localeCompare(b.id)),
      ),
    deleteDesign: (id) => answer({ method: 'deleteDesign', id }, () => void designs.delete(id)),
  };
}
