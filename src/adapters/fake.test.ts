import { describe, expect, it } from 'vitest';
import { createFakeAdapters, HEALTHY_ENVIRONMENT } from './fake';
import { adapters, insideTauri } from './index';
import { tauriAdapters } from './tauri';

const files = { colorIni: '[a]', userCss: 'b' };

describe('createFakeAdapters', () => {
  it('answers like a healthy PC and records every request', async () => {
    const fake = createFakeAdapters();
    expect(await fake.detectEnvironment()).toEqual({ ok: true, value: HEALTHY_ENVIRONMENT });
    expect(await fake.applyTheme('ocean-3f2a', files)).toEqual({ ok: true, value: undefined });
    expect(await fake.restoreSpotify()).toEqual({ ok: true, value: undefined });
    expect(fake.calls).toEqual([
      { method: 'detectEnvironment' },
      { method: 'applyTheme', id: 'ocean-3f2a', files },
      { method: 'restoreSpotify' },
    ]);
  });

  it('remembers the last apply with the Spotify version it was applied to', async () => {
    const fake = createFakeAdapters();
    expect(await fake.readLastApply()).toEqual({ ok: true, value: null });
    await fake.applyTheme('ocean-3f2a', files);
    expect(await fake.readLastApply()).toEqual({
      ok: true,
      value: { id: 'ocean-3f2a', spotifyVersion: HEALTHY_ENVIRONMENT.spotifyVersion },
    });
    const updated = createFakeAdapters(HEALTHY_ENVIRONMENT, { id: 'amber-0001', spotifyVersion: '1.0.0' });
    expect(await updated.readLastApply()).toEqual({ ok: true, value: { id: 'amber-0001', spotifyVersion: '1.0.0' } });
  });

  it('keeps saved designs for its lifetime, sorted by id', async () => {
    const fake = createFakeAdapters();
    await fake.saveDesign('ocean-3f2a', '{"n":1}');
    await fake.saveDesign('amber-0001', '{}');
    await fake.saveDesign('ocean-3f2a', '{"n":2}');
    expect(await fake.listDesigns()).toEqual({
      ok: true,
      value: [
        { id: 'amber-0001', json: '{}' },
        { id: 'ocean-3f2a', json: '{"n":2}' },
      ],
    });
    await fake.deleteDesign('amber-0001');
    expect(await fake.listDesigns()).toMatchObject({
      ok: true,
      value: [{ id: 'ocean-3f2a' }],
    });
  });

  it('fails on request, then succeeds again', async () => {
    const fake = createFakeAdapters({ spotify: 'store', spotifyVersion: null, spicetifyVersion: null });
    const failure = { kind: 'apply-failed', detail: 'error: Spotify version not supported' } as const;
    fake.fail('applyTheme', failure);
    expect(await fake.applyTheme('ocean-3f2a', files)).toEqual({ ok: false, error: failure });
    fake.succeed('applyTheme');
    expect((await fake.applyTheme('ocean-3f2a', files)).ok).toBe(true);
    expect(await fake.detectEnvironment()).toMatchObject({
      ok: true,
      value: { spotify: 'store' },
    });
  });
});

describe('adapters()', () => {
  it('uses the real adapters inside the Tauri window and the fake in a plain browser', () => {
    expect(insideTauri({ __TAURI_INTERNALS__: {} })).toBe(true);
    expect(adapters({ __TAURI_INTERNALS__: {} })).toBe(tauriAdapters);
    expect(insideTauri({})).toBe(false);
    expect(adapters({})).not.toBe(tauriAdapters);
    expect(insideTauri()).toBe(false);
  });
});
