import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getVersion } from '@tauri-apps/api/app';
import { invoke } from '@tauri-apps/api/core';
import { tauriAdapters, toAppError } from './tauri';

vi.mock('@tauri-apps/api/core', () => ({ invoke: vi.fn() }));
vi.mock('@tauri-apps/api/app', () => ({ getVersion: vi.fn() }));
const mockedInvoke = vi.mocked(invoke);

beforeEach(() => {
  mockedInvoke.mockReset();
});

const files = { colorIni: '[ocean-3f2a]\n', userCss: 'body {}\n' };

describe('tauriAdapters', () => {
  it('detectEnvironment calls detect_environment and passes its answer through', async () => {
    const environment = { spotify: 'desktop', spotifyVersion: '1.3.13', spicetifyVersion: '2.46.7' };
    mockedInvoke.mockResolvedValueOnce(environment);
    expect(await tauriAdapters.detectEnvironment()).toEqual({ ok: true, value: environment });
    expect(mockedInvoke).toHaveBeenCalledWith('detect_environment', undefined);
  });

  it('appVersion passes on the version Tauri knows, and a failure as an error', async () => {
    vi.mocked(getVersion).mockResolvedValueOnce('1.0.4');
    expect(await tauriAdapters.appVersion()).toEqual({ ok: true, value: '1.0.4' });
    vi.mocked(getVersion).mockRejectedValueOnce(new Error('not allowed'));
    expect(await tauriAdapters.appVersion()).toEqual({ ok: false, error: { kind: 'unknown', detail: 'not allowed' } });
  });

  it('applyTheme writes the files first, then applies, with camelCase arguments', async () => {
    mockedInvoke.mockResolvedValue(null);
    expect(await tauriAdapters.applyTheme('ocean-3f2a', files)).toEqual({ ok: true, value: undefined });
    expect(mockedInvoke.mock.calls).toEqual([
      ['write_theme_files', { id: 'ocean-3f2a', colorIni: '[ocean-3f2a]\n', userCss: 'body {}\n' }],
      ['spicetify_apply', { id: 'ocean-3f2a' }],
    ]);
  });

  it('applyTheme does not apply when writing the files failed', async () => {
    mockedInvoke.mockRejectedValueOnce({ kind: 'spotify-running-locked', detail: 'user.css: used by another process' });
    expect(await tauriAdapters.applyTheme('ocean-3f2a', files)).toEqual({
      ok: false,
      error: { kind: 'spotify-running-locked', detail: 'user.css: used by another process' },
    });
    expect(mockedInvoke).toHaveBeenCalledTimes(1);
  });

  it('applyTheme reports a failed apply as the Rust error', async () => {
    mockedInvoke.mockResolvedValueOnce(null).mockRejectedValueOnce({ kind: 'apply-failed', detail: 'exit code 1' });
    expect(await tauriAdapters.applyTheme('ocean-3f2a', files)).toEqual({
      ok: false,
      error: { kind: 'apply-failed', detail: 'exit code 1' },
    });
  });

  it('restoreSpotify, saveDesign, listDesigns and deleteDesign call their commands', async () => {
    mockedInvoke.mockResolvedValue(null);
    expect(await tauriAdapters.restoreSpotify()).toEqual({ ok: true, value: undefined });
    expect(await tauriAdapters.saveDesign('ocean-3f2a', '{}')).toEqual({ ok: true, value: undefined });
    expect(await tauriAdapters.deleteDesign('ocean-3f2a')).toEqual({ ok: true, value: undefined });
    mockedInvoke.mockResolvedValueOnce([{ id: 'ocean-3f2a', json: '{}' }]);
    expect(await tauriAdapters.listDesigns()).toEqual({ ok: true, value: [{ id: 'ocean-3f2a', json: '{}' }] });
    expect(mockedInvoke.mock.calls).toEqual([
      ['spicetify_restore', undefined],
      ['save_theme', { id: 'ocean-3f2a', json: '{}' }],
      ['delete_theme', { id: 'ocean-3f2a' }],
      ['list_themes', undefined],
    ]);
  });

  it('readLastApply asks for the note and passes it on, nothing yet being null', async () => {
    mockedInvoke.mockResolvedValueOnce({ id: 'ocean-3f2a', spotifyVersion: '1.3.13', appliedAt: 5 });
    expect(await tauriAdapters.readLastApply()).toEqual({
      ok: true,
      value: { id: 'ocean-3f2a', spotifyVersion: '1.3.13' },
    });
    mockedInvoke.mockResolvedValueOnce(null);
    expect(await tauriAdapters.readLastApply()).toEqual({ ok: true, value: null });
    expect(mockedInvoke.mock.calls.at(-1)).toEqual(['read_last_apply', undefined]);
  });

  it('update requests call their commands; "nothing newer" is null and install returns nothing', async () => {
    mockedInvoke.mockResolvedValueOnce({ version: '0.6.0' });
    expect(await tauriAdapters.checkForUpdate()).toEqual({ ok: true, value: { version: '0.6.0' } });
    expect(mockedInvoke.mock.calls.at(-1)).toEqual(['check_for_update', undefined]);
    mockedInvoke.mockResolvedValueOnce(null);
    expect(await tauriAdapters.checkForUpdate()).toEqual({ ok: true, value: null });
    mockedInvoke.mockResolvedValueOnce(null);
    expect(await tauriAdapters.installUpdate()).toEqual({ ok: true, value: undefined });
    expect(mockedInvoke.mock.calls.at(-1)).toEqual(['install_update', undefined]);
  });

  it('icon requests call their commands with camelCase arguments', async () => {
    mockedInvoke.mockResolvedValueOnce('assets/icons/abc.svg');
    expect(await tauriAdapters.saveIconFile('PHN2Zy8+', 'svg')).toEqual({ ok: true, value: 'assets/icons/abc.svg' });
    mockedInvoke.mockResolvedValueOnce([{ id: 'mdi:heart', setName: 'Material Design Icons', licence: 'Apache-2.0' }]);
    expect((await tauriAdapters.searchIcons('heart')).ok).toBe(true);
    mockedInvoke.mockResolvedValueOnce('<svg/>');
    expect(await tauriAdapters.fetchIconSvg('mdi:heart')).toEqual({ ok: true, value: '<svg/>' });
    expect(mockedInvoke.mock.calls.slice(-3)).toEqual([
      ['save_icon_file', { base64: 'PHN2Zy8+', kind: 'svg' }],
      ['search_icons', { query: 'heart' }],
      ['fetch_icon_svg', { id: 'mdi:heart' }],
    ]);
  });

  it('shortcut requests call their commands', async () => {
    mockedInvoke.mockResolvedValue(null);
    expect(await tauriAdapters.setShortcutIcon('iVBORw0KGgo=')).toEqual({ ok: true, value: undefined });
    expect(await tauriAdapters.resetShortcutIcon()).toEqual({ ok: true, value: undefined });
    mockedInvoke.mockResolvedValueOnce(true);
    expect(await tauriAdapters.shortcutIconActive()).toEqual({ ok: true, value: true });
    expect(mockedInvoke.mock.calls.slice(-3)).toEqual([
      ['set_shortcut_icon', { pngBase64: 'iVBORw0KGgo=' }],
      ['reset_shortcut_icon', undefined],
      ['shortcut_icon_active', undefined],
    ]);
  });

  it('the Spotify button requests call their commands', async () => {
    mockedInvoke.mockResolvedValueOnce(false);
    expect(await tauriAdapters.spotifyButtonAdded()).toEqual({ ok: true, value: false });
    mockedInvoke.mockResolvedValue(null);
    expect(await tauriAdapters.addSpotifyButton()).toEqual({ ok: true, value: undefined });
    expect(await tauriAdapters.removeSpotifyButton()).toEqual({ ok: true, value: undefined });
    expect(mockedInvoke.mock.calls.slice(-3)).toEqual([
      ['spotify_button_status', undefined],
      ['add_spotify_button', undefined],
      ['remove_spotify_button', undefined],
    ]);
  });

  it('never throws: every failure arrives as a Result', async () => {
    mockedInvoke.mockRejectedValue(new Error('IPC bridge gone'));
    for (const run of [
      () => tauriAdapters.detectEnvironment(),
      () => tauriAdapters.restoreSpotify(),
      () => tauriAdapters.saveDesign('ocean-3f2a', '{}'),
      () => tauriAdapters.listDesigns(),
      () => tauriAdapters.deleteDesign('ocean-3f2a'),
      () => tauriAdapters.readLastApply(),
      () => tauriAdapters.saveIconFile('x', 'svg'),
      () => tauriAdapters.searchIcons('x'),
      () => tauriAdapters.fetchIconSvg('a:b'),
      () => tauriAdapters.setShortcutIcon('x'),
      () => tauriAdapters.resetShortcutIcon(),
      () => tauriAdapters.shortcutIconActive(),
      () => tauriAdapters.checkForUpdate(),
      () => tauriAdapters.installUpdate(),
    ]) {
      expect(await run()).toEqual({ ok: false, error: { kind: 'unknown', detail: 'IPC bridge gone' } });
    }
  });
});

describe('toAppError', () => {
  it('keeps a Rust error as it is', () => {
    expect(toAppError({ kind: 'file-io', detail: 'x' })).toEqual({ kind: 'file-io', detail: 'x' });
  });

  it('turns anything else into "unknown", keeping its text', () => {
    expect(toAppError('command delete_everything not found')).toEqual({
      kind: 'unknown',
      detail: 'command delete_everything not found',
    });
    expect(toAppError({ kind: 'exploded', detail: 'x' })).toEqual({
      kind: 'unknown',
      detail: '{"kind":"exploded","detail":"x"}',
    });
    expect(toAppError({ kind: 'file-io', detail: 3 })).toEqual({
      kind: 'unknown',
      detail: '{"kind":"file-io","detail":3}',
    });
    expect(toAppError(null)).toEqual({ kind: 'unknown', detail: 'null' });
  });
});
