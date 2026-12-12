// @vitest-environment jsdom
// The part of the photo reader that needs no canvas. The rest runs in tests/e2e/photo.spec.ts and tests/system/photo.spec.ts.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { canvasPhotoReader } from './photoCanvas';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('reading a saved picture back', () => {
  it('regression: decodes the data URI itself, because the installed app does not allow fetching it', async () => {
    const fetched = vi.fn(() => Promise.reject(new TypeError('Refused to connect: Content Security Policy')));
    const decoded: Blob[] = [];
    vi.stubGlobal('fetch', fetched);
    vi.stubGlobal('createImageBitmap', (blob: Blob) => {
      decoded.push(blob);
      return Promise.reject(new Error('jsdom cannot draw'));
    });
    await canvasPhotoReader().fromDataUri('data:image/jpeg;base64,/9j/4A==');
    expect(fetched).not.toHaveBeenCalled();
    expect(decoded[0]?.type).toBe('image/jpeg');
    expect([...new Uint8Array((await decoded[0]?.arrayBuffer()) ?? new ArrayBuffer(0))]).toEqual([255, 216, 255, 224]);
  });

  it('says unreadable for text that is not a data URI', async () => {
    expect(await canvasPhotoReader().fromDataUri('not a picture')).toEqual({ ok: false, problem: 'unreadable' });
  });
});
