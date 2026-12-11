import { describe, expect, it } from 'vitest';
import { HEALTHY_ENVIRONMENT } from './fake';
import { adapters, fakeEnvironment, insideTauri } from './index';
import { tauriAdapters } from './tauri';

describe('insideTauri', () => {
  it('is true only when Tauri has put its bridge on the page', () => {
    expect(insideTauri({ __TAURI_INTERNALS__: {} })).toBe(true);
    expect(insideTauri({})).toBe(false);
  });
});

describe('adapters', () => {
  it('uses the real adapters inside the desktop app', () => {
    expect(adapters({ __TAURI_INTERNALS__: {} })).toBe(tauriAdapters);
  });

  it('uses a healthy fake PC in a plain browser', async () => {
    const result = await adapters({ location: { search: '' } }).detectEnvironment();
    expect(result).toEqual({ ok: true, value: HEALTHY_ENVIRONMENT });
  });

  it('lets a browser journey pretend Spicetify is missing', async () => {
    const result = await adapters({ location: { search: '?pc=spicetify-missing' } }).detectEnvironment();
    expect(result).toEqual({ ok: true, value: { ...HEALTHY_ENVIRONMENT, spicetifyVersion: null } });
  });

  it('lets a browser journey pretend Spotify updated itself since the last apply', async () => {
    const pc = adapters({ location: { search: '?pc=spotify-updated' } });
    const env = await pc.detectEnvironment();
    const last = await pc.readLastApply();
    expect(env.ok && last.ok && last.value !== null && last.value.spotifyVersion !== env.value.spotifyVersion).toBe(
      true,
    );
  });

  it('lets a browser journey pretend a newer version of the app is published', async () => {
    const pc = adapters({ location: { search: '?pc=update-ready' } });
    expect(await pc.checkForUpdate()).toEqual({ ok: true, value: { version: '9.9.9' } });
    expect(await adapters({ location: { search: '' } }).checkForUpdate()).toEqual({ ok: true, value: null });
  });

  it('works where there is no page address at all', async () => {
    expect((await adapters({}).detectEnvironment()).ok).toBe(true);
  });
});

describe('fakeEnvironment', () => {
  it('knows the three broken PCs', () => {
    expect(fakeEnvironment('?pc=store-spotify').spotify).toBe('store');
    expect(fakeEnvironment('?pc=no-spotify')).toEqual({
      spotify: 'missing',
      spotifyVersion: null,
      spicetifyVersion: null,
    });
  });

  it('falls back to a healthy PC for an unknown name', () => {
    expect(fakeEnvironment('?pc=toaster')).toEqual(HEALTHY_ENVIRONMENT);
    // regression: an object built-in's name once returned that built-in instead of a PC.
    expect(fakeEnvironment('?pc=constructor')).toEqual(HEALTHY_ENVIRONMENT);
  });
});
