// A photo design in the REAL built app (I-004): the real canvas shrinks a picture, Rust saves it as images/<sha256>.jpg,
// the design file points at it, and Apply embeds it in user.css (fake spicetify, temp data folder).
import { $, $$, browser, expect } from '@wdio/globals';
import { existsSync, readdirSync, readFileSync, unlinkSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { openScreen } from './harness';

const tmp = fileURLToPath(new URL('../.tmp/system/', import.meta.url));

/** The app's data folder inside THEME_STUDIO_DATA_DIR (the one with a themes or images folder). */
function appDir(): string {
  const data = `${tmp}data`;
  for (const entry of existsSync(data) ? readdirSync(data) : []) {
    if (entry !== 'spicetify' && (existsSync(`${data}\\${entry}\\themes`) || existsSync(`${data}\\${entry}\\images`)))
      return `${data}\\${entry}`;
  }
  return `${data}\\ThemeStudio`;
}
const images = () => (existsSync(`${appDir()}\\images`) ? readdirSync(`${appDir()}\\images`) : []);
const designs = () =>
  existsSync(`${appDir()}\\themes`) ? readdirSync(`${appDir()}\\themes`).filter((f) => f.endsWith('.json')) : [];

describe('Photo designs in the built app', () => {
  before(async () => {
    for (const file of designs()) unlinkSync(`${appDir()}\\themes\\${file}`);
    await browser.refresh();
    await $('h1').click(); // skip the welcome
  });

  it('reads a picture, saves it by its hash, and keeps it with the saved design', async () => {
    await openScreen($, 'Photo');
    // Hand the page a real picture the way a drop would: draw one in a canvas and set it on the file input.
    await browser.execute(async () => {
      const canvas = document.createElement('canvas');
      canvas.width = 320;
      canvas.height = 200;
      const context = canvas.getContext('2d') as CanvasRenderingContext2D;
      const gradient = context.createLinearGradient(0, 0, 320, 200);
      gradient.addColorStop(0, '#ff7a18');
      gradient.addColorStop(1, '#319197');
      context.fillStyle = gradient;
      context.fillRect(0, 0, 320, 200);
      const blob = await new Promise<Blob>((resolve) => {
        canvas.toBlob((b) => {
          resolve(b as Blob);
        }, 'image/png');
      });
      const transfer = new DataTransfer();
      transfer.items.add(new File([blob], 'sunset.png', { type: 'image/png' }));
      const input = document.querySelector<HTMLInputElement>('input[type=file]') as HTMLInputElement;
      input.files = transfer.files;
      input.dispatchEvent(new Event('change', { bubbles: true }));
    });
    await browser.waitUntil(async () => (await $$('.photo-swatch')).length >= 2);
    await $('.photo-panel input[type=checkbox]').click(); // wallpaper on

    await openScreen($, 'My designs');
    await $('input[aria-label="Name"]').setValue('Sunset');
    await $('button=Save design').click();
    await expect($('li[aria-label="Sunset"]')).toBeDisplayed();

    expect(images().length).toBe(1);
    expect(images()[0]).toMatch(/^[0-9a-f]{64}\.jpg$/);
    const jpeg = readFileSync(`${appDir()}\\images\\${images()[0] ?? ''}`);
    expect([...jpeg.subarray(0, 3)]).toEqual([0xff, 0xd8, 0xff]);
    const saved = JSON.parse(readFileSync(`${appDir()}\\themes\\${designs()[0] ?? ''}`, 'utf8')) as {
      source: { kind: string; image: string };
      wallpaper: { enabled: boolean; image: string };
    };
    expect(saved.source.kind).toBe('photo');
    expect(saved.source.image).toBe(`images/${images()[0] ?? ''}`);
    expect(saved.wallpaper.enabled).toBe(true);
  });

  // The installed app has a security rule (the CSP in tauri.conf.json) that the browser tests do not: only here does it bite.
  it('regression: opens a saved photo design again, picture and all', async () => {
    await browser.refresh(); // nothing of the picture is left in the window
    await $('h1').click(); // skip the welcome
    await openScreen($, 'My designs');
    const card = $('li[aria-label="Sunset"]');
    await card.$('button[aria-label="Show \\"Sunset\\" in the preview"]').click();
    await browser.waitUntil(
      async () => (await card.getText()).match(/In the preview now|could not be opened/) !== null,
    );
    expect(await card.getText()).toContain('In the preview now');
    await expect($('[data-testid="preview"] [data-testid="preview-wallpaper"]')).toBeExisting();
  });
});
