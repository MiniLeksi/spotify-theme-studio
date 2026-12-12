// The real photo reader (I-004 U-03/U-04): shrinks a picture in a canvas, twice. A ~128 px copy gives the pixels for the
// palette; a JPEG of at most 1920 px, kept under ~900 KB, becomes the wallpaper. The engine never sees a canvas.
// Checked in a real browser by tests/e2e/photo.spec.ts (jsdom has no canvas).

import { checkPhotoFile, photoKey, type PhotoReader, type PhotoResult } from './photo';

const SAMPLE_SIDE = 128;
const WALLPAPER_SIDE = 1920;
/** The wallpaper's base64 is kept under this, so `user.css` (which embeds it) stays far below its 1.5 MB limit. */
const WALLPAPER_MAX_CHARS = 900_000;

function draw(bitmap: ImageBitmap, longSide: number): HTMLCanvasElement {
  const scale = Math.min(1, longSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext('2d');
  if (!context) throw new Error('no canvas');
  // JPEG has no transparency: a transparent PNG gets a black backdrop, like Spotify's own.
  context.fillStyle = '#000';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return canvas;
}

async function decode(blob: Blob): Promise<PhotoResult> {
  try {
    const bitmap = await createImageBitmap(blob, { imageOrientation: 'from-image' });
    const sample = draw(bitmap, SAMPLE_SIDE);
    const sampleContext = sample.getContext('2d');
    if (!sampleContext) return { ok: false, problem: 'unreadable' };
    const { data, width, height } = sampleContext.getImageData(0, 0, sample.width, sample.height);

    let side = WALLPAPER_SIDE;
    let uri = '';
    for (const quality of [0.85, 0.75, 0.65, 0.5, 0.4]) {
      uri = draw(bitmap, side).toDataURL('image/jpeg', quality);
      if (uri.length <= WALLPAPER_MAX_CHARS) break;
      if (quality <= 0.65) side = Math.round(side * 0.75);
    }
    bitmap.close();
    const jpegBase64 = uri.slice(uri.indexOf(',') + 1);
    return { ok: true, photo: { key: photoKey(jpegBase64), pixels: data, width, height, jpegBase64, dataUri: uri } };
  } catch {
    return { ok: false, problem: 'unreadable' };
  }
}

/**
 * A `data:<type>;base64,…` text as a file in memory. Decoded here rather than with `fetch`: the installed app's security
 * rule (the CSP in tauri.conf.json) refuses to fetch data URIs, and the browser tests run without that rule.
 */
function blobFrom(uri: string): Blob {
  const match = /^data:([^;,]*);base64,(.*)$/s.exec(uri);
  if (!match) throw new Error('not a data URI');
  const bytes = Uint8Array.from(atob(match[2] ?? ''), (c) => c.charCodeAt(0));
  return new Blob([bytes], { type: match[1] ?? '' });
}

/**
 * The reader the app uses.
 *
 * @example
 * <App adapters={adapters()} photos={canvasPhotoReader()} />
 */
export function canvasPhotoReader(): PhotoReader {
  return {
    read: (file) => {
      const problem = checkPhotoFile(file);
      return problem ? Promise.resolve({ ok: false, problem }) : decode(file);
    },
    fromDataUri: async (uri) => {
      try {
        return await decode(blobFrom(uri));
      } catch {
        return { ok: false, problem: 'unreadable' };
      }
    },
  };
}
