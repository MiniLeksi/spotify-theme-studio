// The owner's own picture as the Spotify shortcut's icon, in the REAL built app: upload a photo, make the shortcut,
// switch to another photo, make it again, and ask Windows which picture the shortcut wears each time.
import { $, browser, expect } from '@wdio/globals';
import { execFileSync } from 'node:child_process';
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { openScreen } from './harness';

const tmp = fileURLToPath(new URL('../.tmp/system/', import.meta.url));
const shortcut = `${tmp}data\\Desktop\\Spotify (Morphfy JS Atelier).lnk`;
const shellIcon = fileURLToPath(new URL('./shell-icon.ps1', import.meta.url));

/** A stand-in for a photo: a big opaque picture in one strong colour with some detail, saved as a file. */
async function photo(name: string, colour: string): Promise<string> {
  const uri = await browser.execute((fill: string) => {
    const canvas = document.createElement('canvas');
    canvas.width = 1600;
    canvas.height = 1200;
    const context = canvas.getContext('2d');
    if (!context) return '';
    context.fillStyle = fill;
    context.fillRect(0, 0, 1600, 1200);
    context.fillStyle = '#ffffff';
    context.beginPath();
    context.arc(800, 600, 200, 0, Math.PI * 2);
    context.fill();
    return canvas.toDataURL('image/jpeg', 0.92);
  }, colour);
  mkdirSync(`${tmp}photos`, { recursive: true });
  const path = `${tmp}photos\\${name}`;
  writeFileSync(path, Buffer.from(uri.slice(uri.indexOf(',') + 1), 'base64'));
  return path;
}

/** A two-colour round sticker on a see-through background: not a "photo", and not a one-colour drawing either. */
async function sticker(name: string): Promise<string> {
  const uri = await browser.execute(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 600;
    canvas.height = 600;
    const context = canvas.getContext('2d');
    if (!context) return '';
    for (const [fill, radius] of [
      ['#10c030', 290],
      ['#0a7020', 90],
    ] as const) {
      context.fillStyle = fill;
      context.beginPath();
      context.arc(300, 300, radius, 0, Math.PI * 2);
      context.fill();
    }
    return canvas.toDataURL('image/png');
  });
  mkdirSync(`${tmp}photos`, { recursive: true });
  const path = `${tmp}photos\\${name}`;
  writeFileSync(path, Buffer.from(uri.slice(uri.indexOf(',') + 1), 'base64'));
  return path;
}

/** The average colour of the icon Windows shows for the shortcut. */
function shownColour(): [number, number, number] {
  const out = execFileSync(
    'powershell.exe',
    ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', shellIcon, '-Path', shortcut],
    { encoding: 'utf8' },
  );
  return out.trim().split(',').map(Number) as [number, number, number];
}

/** How solid the very corner of the shortcut's icon file is: 0 see-through, 255 solid. */
async function cornerAlpha(): Promise<number> {
  // An .ico with one PNG inside: the picture starts after the 6 + 16 byte headers.
  const png = readFileSync(`${tmp}data\\ThemeStudio\\shortcut\\${iconFile()}`).subarray(22).toString('base64');
  return browser.execute(async (data: string) => {
    // Decoded by hand: the app's security rules forbid fetching a data: address.
    const bytes = Uint8Array.from(atob(data), (c) => c.charCodeAt(0));
    const bitmap = await createImageBitmap(new Blob([bytes], { type: 'image/png' }));
    const canvas = document.createElement('canvas');
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const context = canvas.getContext('2d');
    context?.drawImage(bitmap, 0, 0);
    return context?.getImageData(2, 2, 1, 1).data[3] ?? -1;
  }, png);
}

/** Uploads a picture as the Spotify logo and presses the shortcut button, then waits for the answer. */
async function wear(path: string): Promise<void> {
  const upload = $('input[type="file"]');
  if (!(await upload.isExisting())) await $('button[aria-label="Choose a picture for Spotify logo"]').click();
  await upload.setValue(path);
  const said = $('[aria-label="New picture for Spotify logo"] [role="status"]');
  const answer = $('[aria-label="Spotify shortcut"] [role="status"]');
  // The new picture is in once the app says so and has taken back the shortcut's old "Done".
  await browser.waitUntil(async () => (await said.getText()).startsWith('Done') && (await answer.getText()) === '', {
    timeoutMsg: 'the app did not take the uploaded picture',
  });
  await $('button=Make a Spotify shortcut with this icon').click();
  await browser.waitUntil(async () => (await answer.getText()).startsWith('Done'), {
    timeout: 20_000,
    timeoutMsg: 'the shortcut was not made',
  });
}

/** The icon file the shortcut points at. */
const iconFile = () => readdirSync(`${tmp}data\\ThemeStudio\\shortcut`).join();

describe('Morphfy JS Atelier icon from a photo', () => {
  after(async () => {
    const remove = $('button=Remove my shortcut');
    if (await remove.isExisting()) await remove.click();
    await $('[role="radio"]=Original Spotify').click();
  });

  it('regression: the shortcut wears the whole uploaded JPG photo, and the new one after switching', async () => {
    await openScreen($, 'Icons');
    await $('button*=Desktop shortcut').click();

    await wear(await photo('red.jpg', '#e01010'));
    const [r1, g1, b1] = shownColour();
    // Mostly the photo's own red (the white dot in it lightens the average a little).
    expect(r1).toBeGreaterThan(180);
    expect(Math.max(g1, b1)).toBeLessThan(90);
    const first = iconFile();

    await wear(await photo('blue.jpg', '#1030e0'));
    const [r2, g2, b2] = shownColour();
    expect(b2).toBeGreaterThan(180);
    expect(Math.max(r2, g2)).toBeLessThan(100);
    // A new file name, or the Desktop would keep showing the red one.
    expect(iconFile()).not.toBe(first);
  });

  it('regression: a picture with see-through parts is worn in its own colours, not as a one-colour shape', async () => {
    await wear(await sticker('sticker.png'));
    const [r, g, b] = shownColour();
    // Green, as uploaded. Painted as a stencil it would be the design's text colour: red, green and blue alike.
    expect(g).toBeGreaterThan(100);
    expect(g - Math.max(r, b)).toBeGreaterThan(60);
    // The owner: "it keeps the transparent background on the icons": no square behind the sticker.
    expect(await cornerAlpha()).toBe(0);
  });
});
