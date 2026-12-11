// In-memory adapters for UI tests and the Playwright journeys (architecture.md, "Test seams"): no PC, no Spotify.
// A test can script failures and read back what the UI asked for.

import type { SpicetifyFiles } from '../engine/render';
import { err, ok, type Result } from '../engine/result';
import type { FontRef } from '../engine/theme';
import type { Adapters, AppError, Environment, GoogleFontHit, LastApply, StoredDesign } from './types';

/** One request the UI made, in order. */
export type FakeCall =
  | { method: 'detectEnvironment' }
  | { method: 'applyTheme'; id: string; files: SpicetifyFiles }
  | { method: 'readLastApply' }
  | { method: 'restoreSpotify' }
  | { method: 'saveDesign'; id: string; json: string }
  | { method: 'listDesigns' }
  | { method: 'deleteDesign'; id: string }
  | { method: 'listWindowsFonts' }
  | { method: 'searchGoogleFonts'; query: string }
  | { method: 'downloadGoogleFont'; family: string; weights: number[] }
  | { method: 'readAsset'; path: string }
  | { method: 'saveImage'; jpegBase64: string };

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

/** Windows fonts the fake PC has. */
export const FAKE_WINDOWS_FONTS = ['Arial', 'Bahnschrift', 'Consolas', 'Georgia', 'Segoe UI'];

/** The fake's small Google Fonts catalogue. */
export const FAKE_GOOGLE_FONTS: GoogleFontHit[] = [
  { family: 'Lobster', category: 'Display', weights: [400] },
  { family: 'Pacifico', category: 'Handwriting', weights: [400] },
  { family: 'Space Grotesk', category: 'Sans Serif', weights: [300, 400, 500, 600, 700] },
];

/** A tiny stand-in for a font file; the engine only checks the data URI's shape. */
export const FAKE_FONT_URI = 'data:font/woff2;base64,d09GMgABAAAAAA';

/** A tiny stand-in for a saved photo (starts like a real JPEG); the engine only checks the data URI's shape. */
export const FAKE_IMAGE_URI = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQ';

/** A short stand-in for a SHA-256: 64 hex characters that depend on the text (not secure, only stable). */
function fakeHash(text: string): string {
  let h = 2166136261;
  let out = '';
  for (let round = 0; round < 8; round += 1) {
    for (let i = 0; i < text.length; i += 1) h = Math.imul(h ^ text.charCodeAt(i), 16777619) >>> 0;
    h = Math.imul(h ^ round, 16777619) >>> 0;
    out += h.toString(16).padStart(8, '0');
  }
  return out;
}

/**
 * Fresh fake adapters. Saved designs live in a Map for the fake's lifetime.
 *
 * @example
 * const fake = createFakeAdapters();
 * fake.fail('applyTheme', { kind: 'apply-failed', detail: 'error: Spotify version not supported' });
 */
export function createFakeAdapters(
  environment: Environment = HEALTHY_ENVIRONMENT,
  startLastApply: LastApply | null = null,
): FakeAdapters {
  let lastApply = startLastApply;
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
    applyTheme: (id, files) =>
      answer({ method: 'applyTheme', id, files }, () => {
        lastApply = { id, spotifyVersion: environment.spotifyVersion };
      }),
    readLastApply: () => answer({ method: 'readLastApply' }, () => lastApply),
    restoreSpotify: () => answer({ method: 'restoreSpotify' }, () => undefined),
    saveDesign: (id, json) => answer({ method: 'saveDesign', id, json }, () => void designs.set(id, json)),
    listDesigns: () =>
      answer({ method: 'listDesigns' }, (): StoredDesign[] =>
        [...designs].map(([id, json]) => ({ id, json })).sort((a, b) => a.id.localeCompare(b.id)),
      ),
    deleteDesign: (id) => answer({ method: 'deleteDesign', id }, () => void designs.delete(id)),
    listWindowsFonts: () => answer({ method: 'listWindowsFonts' }, () => [...FAKE_WINDOWS_FONTS]),
    searchGoogleFonts: (query) =>
      answer({ method: 'searchGoogleFonts', query }, () =>
        query.trim() === ''
          ? []
          : FAKE_GOOGLE_FONTS.filter((f) => f.family.toLowerCase().includes(query.trim().toLowerCase())),
      ),
    downloadGoogleFont: (family, weights) => {
      const hit = FAKE_GOOGLE_FONTS.find((f) => f.family.toLowerCase() === family.toLowerCase());
      if (!hit) {
        calls.push({ method: 'downloadGoogleFont', family, weights });
        return Promise.resolve(err({ kind: 'refused', detail: `no Google font called ${family}` }));
      }
      const id = `google-${hit.family.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
      return answer({ method: 'downloadGoogleFont', family, weights }, (): FontRef => ({
        id,
        family: hit.family,
        source: 'google',
        file: `assets/fonts/${id}.woff2`,
        weights: hit.weights,
      }));
    },
    readAsset: (path) =>
      answer({ method: 'readAsset', path }, () => (path.startsWith('images/') ? FAKE_IMAGE_URI : FAKE_FONT_URI)),
    saveImage: (jpegBase64) =>
      jpegBase64.startsWith('/9j/')
        ? answer({ method: 'saveImage', jpegBase64 }, () => `images/${fakeHash(jpegBase64)}.jpg`)
        : Promise.resolve(err({ kind: 'refused', detail: 'the picture is not a JPEG' })),
  };
}
