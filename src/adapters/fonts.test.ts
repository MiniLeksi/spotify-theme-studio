// The font adapters (I-006 U-04): the real ones call their Rust commands; the fake behaves like a PC with fonts.
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { invoke } from '@tauri-apps/api/core';
import { createFakeAdapters } from './fake';
import { tauriAdapters } from './tauri';

vi.mock('@tauri-apps/api/core', () => ({ invoke: vi.fn() }));
const mockedInvoke = vi.mocked(invoke);
beforeEach(() => {
  mockedInvoke.mockReset();
});

describe('tauriAdapters (fonts and assets)', () => {
  it('lists Windows fonts, searches and downloads Google fonts, and reads assets', async () => {
    mockedInvoke.mockResolvedValueOnce(['Arial']);
    expect(await tauriAdapters.listWindowsFonts()).toEqual({ ok: true, value: ['Arial'] });
    mockedInvoke.mockResolvedValueOnce([{ family: 'Lobster', category: 'Display', weights: [400] }]);
    expect((await tauriAdapters.searchGoogleFonts('lob')).ok).toBe(true);
    const font = {
      id: 'google-lobster',
      family: 'Lobster',
      source: 'google',
      file: 'assets/fonts/google-lobster.woff2',
      weights: [400],
    };
    mockedInvoke.mockResolvedValueOnce(font);
    expect(await tauriAdapters.downloadGoogleFont('Lobster', [400])).toEqual({ ok: true, value: font });
    mockedInvoke.mockResolvedValueOnce('data:font/woff2;base64,AAAA');
    expect(await tauriAdapters.readAsset('assets/fonts/inter.woff2')).toEqual({
      ok: true,
      value: 'data:font/woff2;base64,AAAA',
    });
    expect(mockedInvoke.mock.calls).toEqual([
      ['list_windows_fonts', undefined],
      ['search_google_fonts', { query: 'lob' }],
      ['download_google_font', { family: 'Lobster', weights: [400] }],
      ['read_asset', { path: 'assets/fonts/inter.woff2' }],
    ]);
  });

  it('reports an offline search as the Rust error', async () => {
    mockedInvoke.mockRejectedValueOnce({ kind: 'offline', detail: 'dns error' });
    expect(await tauriAdapters.searchGoogleFonts('x')).toEqual({
      ok: false,
      error: { kind: 'offline', detail: 'dns error' },
    });
  });
});

describe('fake adapters (fonts and assets)', () => {
  it('has Windows fonts, finds Google fonts by name, downloads them and serves font files', async () => {
    const fake = createFakeAdapters();
    const windows = await fake.listWindowsFonts();
    expect(windows.ok && windows.value).toContain('Georgia');
    const hits = await fake.searchGoogleFonts('lob');
    expect(hits.ok && hits.value.map((h) => h.family)).toEqual(['Lobster']);
    const font = await fake.downloadGoogleFont('Lobster', [400]);
    expect(font.ok && font.value).toMatchObject({
      id: 'google-lobster',
      source: 'google',
      file: 'assets/fonts/google-lobster.woff2',
    });
    const asset = await fake.readAsset('assets/fonts/google-lobster.woff2');
    expect(asset.ok && asset.value).toMatch(/^data:font\/woff2;base64,/);
    expect(fake.calls.map((c) => c.method)).toEqual([
      'listWindowsFonts',
      'searchGoogleFonts',
      'downloadGoogleFont',
      'readAsset',
    ]);
  });

  it('can be told to be offline', async () => {
    const fake = createFakeAdapters();
    fake.fail('searchGoogleFonts', { kind: 'offline', detail: 'unplugged' });
    expect(await fake.searchGoogleFonts('lob')).toEqual({ ok: false, error: { kind: 'offline', detail: 'unplugged' } });
  });

  it('refuses a font that is not in its catalogue', async () => {
    const result = await createFakeAdapters().downloadGoogleFont('Nope', [400]);
    expect(!result.ok && result.error.kind).toBe('refused');
  });
});
