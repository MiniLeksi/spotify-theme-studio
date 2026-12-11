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

  it('offers a newer version of the app only when the PC was set up with one, and takes it once installed', async () => {
    const current = createFakeAdapters();
    expect(await current.checkForUpdate()).toEqual({ ok: true, value: null });
    const behind = createFakeAdapters(HEALTHY_ENVIRONMENT, null, { version: '9.9.9' });
    expect(await behind.checkForUpdate()).toEqual({ ok: true, value: { version: '9.9.9' } });
    expect(await behind.installUpdate()).toEqual({ ok: true, value: undefined });
    expect(await behind.checkForUpdate()).toEqual({ ok: true, value: null });
    expect(behind.calls.map((c) => c.method)).toEqual(['checkForUpdate', 'installUpdate', 'checkForUpdate']);
    expect(await createFakeAdapters().installUpdate()).toMatchObject({ ok: false, error: { kind: 'update-failed' } });
  });

  it('saves icon files under a name made from their content, and reads them back', async () => {
    const fake = createFakeAdapters();
    const saved = await fake.saveIconFile('PHN2Zy8+', 'svg');
    expect(saved.ok && saved.value).toMatch(/^assets\/icons\/[0-9a-f]{64}\.svg$/);
    expect(await fake.saveIconFile('PHN2Zy8+', 'svg')).toEqual(saved);
    const path = saved.ok ? saved.value : '';
    expect(await fake.readAsset(path)).toEqual({ ok: true, value: 'data:image/svg+xml;base64,PHN2Zy8+' });
    expect((await fake.saveIconFile('x', 'exe' as 'svg')).ok).toBe(false);
  });

  it('makes and removes the shortcut icon, and says whether it is in place', async () => {
    const fake = createFakeAdapters();
    expect(await fake.shortcutIconActive()).toEqual({ ok: true, value: false });
    expect(await fake.setShortcutIcon('iVBORw0KGgo=')).toEqual({ ok: true, value: undefined });
    expect(await fake.shortcutIconActive()).toEqual({ ok: true, value: true });
    expect(await fake.resetShortcutIcon()).toEqual({ ok: true, value: undefined });
    expect(await fake.shortcutIconActive()).toEqual({ ok: true, value: false });
  });

  it('searches icons by name and hands out an SVG for one', async () => {
    const fake = createFakeAdapters();
    const found = await fake.searchIcons('heart');
    expect(found.ok && found.value.map((h) => h.id)).toContain('mdi:heart');
    expect(await fake.searchIcons('   ')).toEqual({ ok: true, value: [] });
    const svg = await fake.fetchIconSvg('mdi:heart');
    expect(svg.ok && svg.value).toMatch(/^<svg /);
    expect((await fake.fetchIconSvg('nope:nothing')).ok).toBe(false);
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
