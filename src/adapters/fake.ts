// In-memory adapters for UI tests and the Playwright journeys (architecture.md, "Test seams"): no PC, no Spotify.
// A test can script failures and read back what the UI asked for.

import type { SpicetifyFiles } from '../engine/render';
import { err, ok, type Result } from '../engine/result';
import type { FontRef } from '../engine/theme';
import type {
  Adapters,
  AppError,
  Environment,
  GoogleFontHit,
  IconFileKind,
  IconHit,
  LastApply,
  StoredDesign,
  UpdateInfo,
} from './types';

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
  | { method: 'saveImage'; jpegBase64: string }
  | { method: 'saveIconFile'; base64: string; kind: IconFileKind }
  | { method: 'searchIcons'; query: string }
  | { method: 'fetchIconSvg'; id: string }
  | { method: 'setShortcutIcon'; pngBase64: string }
  | { method: 'resetShortcutIcon' }
  | { method: 'shortcutIconActive' }
  | { method: 'appVersion' }
  | { method: 'checkForUpdate' }
  | { method: 'installUpdate' }
  | { method: 'spotifyButtonAdded' }
  | { method: 'addSpotifyButton' }
  | { method: 'removeSpotifyButton' };

/** The fake, with its controls. */
export interface FakeAdapters extends Adapters {
  /** Every request so far. */
  readonly calls: FakeCall[];
  /** Makes the next requests of `method` fail with `error` (until `succeed` is called). */
  fail(method: FakeCall['method'], error: AppError): void;
  /** Makes `method` succeed again. */
  succeed(method: FakeCall['method']): void;
  /** Publishes a newer version of the app, as if a release appeared while the app was open. */
  publishUpdate(update: UpdateInfo): void;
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

/** The fake's small online icon library. */
export const FAKE_ICON_HITS: IconHit[] = [
  { id: 'mdi:heart', setName: 'Material Design Icons', licence: 'Apache-2.0' },
  { id: 'mdi:heart-outline', setName: 'Material Design Icons', licence: 'Apache-2.0' },
  { id: 'tabler:play', setName: 'Tabler Icons', licence: 'MIT' },
];

/** What the fake sends for any icon of its library. */
export const FAKE_ICON_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M12 21l-9-9a5 5 0 0 1 9-4a5 5 0 0 1 9 4z"/></svg>';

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
  startUpdate: UpdateInfo | null = null,
): FakeAdapters {
  let lastApply = startLastApply;
  let pendingUpdate = startUpdate;
  let shortcutIcon = false;
  let spotifyButton = false;
  const calls: FakeCall[] = [];
  const failures = new Map<FakeCall['method'], AppError>();
  const designs = new Map<string, string>();
  /** Icon files saved so far: path → data URI. */
  const iconFiles = new Map<string, string>();
  const answer = <T>(call: FakeCall, value: () => T): Promise<Result<T, AppError>> => {
    calls.push(call);
    const failure = failures.get(call.method);
    return Promise.resolve(failure ? err(failure) : ok(value()));
  };
  return {
    calls,
    fail: (method, error) => failures.set(method, error),
    succeed: (method) => failures.delete(method),
    publishUpdate: (update) => {
      pendingUpdate = update;
    },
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
      answer({ method: 'readAsset', path }, () =>
        path.startsWith('images/') ? FAKE_IMAGE_URI : (iconFiles.get(path) ?? FAKE_FONT_URI),
      ),
    saveIconFile: (base64, kind) => {
      if (!['svg', 'png', 'webp'].includes(kind)) {
        calls.push({ method: 'saveIconFile', base64, kind });
        return Promise.resolve(err({ kind: 'refused', detail: 'only SVG, PNG and WebP pictures can be icons' }));
      }
      return answer({ method: 'saveIconFile', base64, kind }, () => {
        const path = `assets/icons/${fakeHash(base64)}.${kind}`;
        iconFiles.set(path, `data:image/${kind === 'svg' ? 'svg+xml' : kind};base64,${base64}`);
        return path;
      });
    },
    spotifyButtonAdded: () => answer({ method: 'spotifyButtonAdded' }, () => spotifyButton),
    addSpotifyButton: () =>
      answer({ method: 'addSpotifyButton' }, () => {
        spotifyButton = true;
      }),
    removeSpotifyButton: () =>
      answer({ method: 'removeSpotifyButton' }, () => {
        spotifyButton = false;
      }),
    setShortcutIcon: (pngBase64) =>
      answer({ method: 'setShortcutIcon', pngBase64 }, () => {
        shortcutIcon = true;
      }),
    resetShortcutIcon: () =>
      answer({ method: 'resetShortcutIcon' }, () => {
        shortcutIcon = false;
      }),
    shortcutIconActive: () => answer({ method: 'shortcutIconActive' }, () => shortcutIcon),
    appVersion: () => answer({ method: 'appVersion' }, () => '1.0.0'),
    checkForUpdate: () => answer({ method: 'checkForUpdate' }, () => pendingUpdate),
    installUpdate: () => {
      calls.push({ method: 'installUpdate' });
      const failure = failures.get('installUpdate');
      if (failure) return Promise.resolve(err(failure));
      if (pendingUpdate === null) {
        return Promise.resolve(err({ kind: 'update-failed', detail: 'no newer version is published' }));
      }
      pendingUpdate = null; // the real app closes and reopens as the new version; the fake just forgets the update
      return Promise.resolve(ok(undefined));
    },
    searchIcons: (query) =>
      answer({ method: 'searchIcons', query }, () =>
        query.trim() === ''
          ? []
          : FAKE_ICON_HITS.filter((h) => h.id.includes(query.trim().toLowerCase().replace(/\s+/g, '-'))),
      ),
    fetchIconSvg: (id) => {
      calls.push({ method: 'fetchIconSvg', id });
      if (!FAKE_ICON_HITS.some((h) => h.id === id)) {
        return Promise.resolve(err({ kind: 'refused', detail: `no icon called ${id}` }));
      }
      const failure = failures.get('fetchIconSvg');
      return Promise.resolve(failure ? err(failure) : ok(FAKE_ICON_SVG));
    },
    saveImage: (jpegBase64) =>
      jpegBase64.startsWith('/9j/')
        ? answer({ method: 'saveImage', jpegBase64 }, () => `images/${fakeHash(jpegBase64)}.jpg`)
        : Promise.resolve(err({ kind: 'refused', detail: 'the picture is not a JPEG' })),
  };
}
