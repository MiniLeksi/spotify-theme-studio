// The photo adapters (I-004 U-03): the real one calls its Rust command; the fake behaves like a PC that keeps pictures by name.
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { invoke } from '@tauri-apps/api/core';
import { createFakeAdapters, FAKE_IMAGE_URI } from './fake';
import { tauriAdapters } from './tauri';

vi.mock('@tauri-apps/api/core', () => ({ invoke: vi.fn() }));
const mockedInvoke = vi.mocked(invoke);
beforeEach(() => {
  mockedInvoke.mockReset();
});

describe('tauriAdapters.saveImage', () => {
  it('sends the base64 to save_image and returns the path', async () => {
    mockedInvoke.mockResolvedValueOnce('images/abc.jpg');
    expect(await tauriAdapters.saveImage('/9j/AAAA')).toEqual({ ok: true, value: 'images/abc.jpg' });
    expect(mockedInvoke).toHaveBeenCalledWith('save_image', { jpegBase64: '/9j/AAAA' });
  });
  it('passes a refusal through', async () => {
    mockedInvoke.mockRejectedValueOnce({ kind: 'refused', detail: 'the picture is not a JPEG' });
    expect(await tauriAdapters.saveImage('R0lG')).toEqual({
      ok: false,
      error: { kind: 'refused', detail: 'the picture is not a JPEG' },
    });
  });
});

describe('fake saveImage', () => {
  it('names a picture by its content: the same picture, the same path', async () => {
    const fake = createFakeAdapters();
    const a = await fake.saveImage('/9j/AAAA');
    const b = await fake.saveImage('/9j/AAAA');
    const c = await fake.saveImage('/9j/BBBB');
    expect(a).toEqual(b);
    expect(a).not.toEqual(c);
    expect(a.ok && /^images\/[0-9a-f]{64}\.jpg$/.test(a.value)).toBe(true);
  });
  it('refuses what is not a JPEG, like the real one', async () => {
    const result = await createFakeAdapters().saveImage('R0lGODlh');
    expect(result.ok).toBe(false);
  });
  it('gives a saved picture back as an image data URI', async () => {
    const fake = createFakeAdapters();
    expect(await fake.readAsset('images/x.jpg')).toEqual({ ok: true, value: FAKE_IMAGE_URI });
  });
});
