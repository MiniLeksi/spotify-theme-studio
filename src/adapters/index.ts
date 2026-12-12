// The one place the UI gets its adapters from (architecture.md, "Test seams"). Inside the desktop app the real ones;
// in a plain browser (the Playwright journeys, `npm run vite:dev`) the in-memory fake, so the UI works without a PC behind it.

import { createFakeAdapters, HEALTHY_ENVIRONMENT } from './fake';
import { manyRecordsAdapters } from './manyRecords.testkit';
import { tauriAdapters } from './tauri';
import { createFakeWindow, cssZoomWindow, tauriWindow, type WindowControls } from './windowControls';
import type { Adapters, Environment } from './types';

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
  if (insideTauri(scope)) return tauriAdapters;
  const search = 'location' in scope ? (scope as { location: { search: string } }).location.search : '';
  // A PC whose Spotify updated itself after the owner's last apply: the design was applied on the old version.
  if (new URLSearchParams(search).get('pc') === 'spotify-updated') {
    return createFakeAdapters(
      { ...HEALTHY_ENVIRONMENT, spotifyVersion: '1.3.14.3000.gnewer' },
      { id: 'night-drive-3f2a', spotifyVersion: HEALTHY_ENVIRONMENT.spotifyVersion },
    );
  }
  // A PC where a newer version of Morphfy JS Atelier itself is published.
  if (new URLSearchParams(search).get('pc') === 'update-ready') {
    return createFakeAdapters(HEALTHY_ENVIRONMENT, null, { version: '9.9.9' });
  }
  // A PC with hundreds of saved designs and fonts, for the many-records tests.
  if (new URLSearchParams(search).get('pc') === 'many-records') return manyRecordsAdapters();
  return createFakeAdapters(fakeEnvironment(search));
}

/** The window's own buttons for this run: the real window inside the desktop app, a recording fake in a plain browser. */
export function windowControls(scope: object = globalThis): WindowControls {
  return insideTauri(scope) ? tauriWindow : cssZoomWindow(createFakeWindow());
}

/** The PCs a browser journey can pretend to be, chosen with `?pc=<name>` (the Playwright journeys use them). */
const FAKE_PCS: Readonly<Record<string, Environment>> = {
  'spicetify-missing': { ...HEALTHY_ENVIRONMENT, spicetifyVersion: null },
  'store-spotify': { ...HEALTHY_ENVIRONMENT, spotify: 'store' },
  'no-spotify': { spotify: 'missing', spotifyVersion: null, spicetifyVersion: null },
};

/**
 * The fake PC for a page address's query string; a healthy one unless `pc` names another.
 *
 * @example
 * fakeEnvironment('?pc=spicetify-missing').spicetifyVersion; // null
 */
export function fakeEnvironment(search: string): Environment {
  const name = new URLSearchParams(search).get('pc');
  // Own keys only: "constructor" or "toString" must not pick up an object built-in.
  const pc = name !== null && Object.hasOwn(FAKE_PCS, name) ? FAKE_PCS[name] : undefined;
  return pc ?? HEALTHY_ENVIRONMENT;
}

export type {
  Adapters,
  AppError,
  AppErrorKind,
  Environment,
  GoogleFontHit,
  IconFileKind,
  IconHit,
  LastApply,
  StoredDesign,
  UpdateInfo,
} from './types';
export type { WindowControls } from './windowControls';
