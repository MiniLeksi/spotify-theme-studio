// The Photo screen in a real browser (I-004): the real canvas reads a real picture (jsdom cannot), the palette follows,
// the wallpaper preview and its controls work, and nothing spills at phone width.
import { deflateSync } from 'node:zlib';
import { expect, test, type Page } from '@playwright/test';

/** A tiny valid PNG: `rgb(left)` on the left half, `rgb(right)` on the right. */
function png(width: number, height: number, left: [number, number, number], right: [number, number, number]): Buffer {
  const crcTable = Array.from({ length: 256 }, (_, n) => {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    return c >>> 0;
  });
  const crc = (buf: Buffer) => {
    let c = 0xffffffff;
    for (const byte of buf) c = (crcTable[(c ^ byte) & 0xff] as number) ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
  const chunk = (type: string, data: Buffer) => {
    const body = Buffer.concat([Buffer.from(type), data]);
    const out = Buffer.alloc(body.length + 8);
    out.writeUInt32BE(data.length, 0);
    body.copy(out, 4);
    out.writeUInt32BE(crc(body), body.length + 4);
    return out;
  };
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header.set([8, 2, 0, 0, 0], 8); // 8-bit RGB
  const rows: number[] = [];
  for (let y = 0; y < height; y += 1) {
    rows.push(0);
    for (let x = 0; x < width; x += 1) rows.push(...(x < width / 2 ? left : right));
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(Buffer.from(rows))),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

const RED_BLUE = png(96, 64, [200, 40, 40], [30, 60, 160]);
const WHITE = png(96, 64, [255, 255, 255], [250, 250, 250]);

async function choose(page: Page, buffer: Buffer, name = 'holiday.png', mimeType = 'image/png') {
  await page.getByLabel('Choose a picture').setInputFiles({ name, mimeType, buffer });
}
const accent = (page: Page) =>
  page.getByTestId('preview').evaluate((el) => (el as HTMLElement).style.getPropertyValue('--spice-button'));

test('a picture gives its colours; another swatch changes the accent and the preview', async ({ page }) => {
  await page.goto('/?start=photo');
  const before = await accent(page);
  await choose(page, RED_BLUE);
  const swatches = page.getByRole('button', { name: /as the accent$/ });
  await expect(swatches.first()).toBeVisible();
  expect(await swatches.count()).toBeGreaterThanOrEqual(2);
  const first = await accent(page);
  expect(first).not.toBe(before);
  for (let i = 0; i < (await swatches.count()); i += 1) {
    if ((await swatches.nth(i).getAttribute('aria-pressed')) === 'false') {
      await swatches.nth(i).click();
      break;
    }
  }
  await expect.poll(() => accent(page)).not.toBe(first);
});

test('wallpaper on: the picture shows behind the preview, blur and look change it, and a white picture is darkened for readability', async ({
  page,
}) => {
  await page.goto('/?start=photo');
  await choose(page, WHITE);
  await page.getByRole('checkbox', { name: 'Show my picture behind Spotify' }).check();
  const wall = page.getByTestId('preview-wallpaper');
  await expect(wall).toBeVisible();
  await expect(wall).toHaveCSS('filter', /blur\(16px\)/);
  await page.getByRole('slider', { name: 'Blur' }).fill('40');
  await expect(wall).toHaveCSS('filter', /blur\(40px\)/);
  await page.getByRole('radio', { name: 'Vivid' }).check({ force: true });
  await expect(wall).toHaveCSS('filter', /saturate/);

  await page.getByRole('slider', { name: 'Darken' }).fill('0');
  const shown = Number(await page.getByRole('slider', { name: 'Darken' }).inputValue());
  expect(shown).toBeGreaterThan(0);
  await expect(page.getByText(/darken/i).first()).toBeVisible();
});

test('a file that is not a picture is explained and nothing breaks', async ({ page }) => {
  await page.goto('/?start=photo');
  await choose(page, Buffer.from('hello'), 'notes.txt', 'text/plain');
  await expect(page.getByRole('alert')).toContainText('not a picture');
  await choose(page, Buffer.from('definitely not a png'), 'broken.png', 'image/png');
  await expect(page.getByRole('alert')).toContainText('could not read');
  await choose(page, RED_BLUE);
  await expect(page.getByRole('alert')).toHaveCount(0);
});

test('Apply with a photo and the wallpaper works on the fake PC', async ({ page }) => {
  await page.goto('/?start=photo');
  await choose(page, RED_BLUE);
  await page.getByRole('checkbox', { name: 'Show my picture behind Spotify' }).check();
  await page.getByRole('button', { name: 'Apply', exact: true }).click();
  await expect(page.getByText(/Done/)).toBeVisible();
});

test('the Photo screen fits from 320 to 1440 px, also with large text', async ({ page }) => {
  await page.goto('/?start=settings');
  await page.getByRole('radio', { name: 'Large' }).check({ force: true });
  await page.getByRole('button', { name: 'Photo', exact: true }).click();
  await choose(page, RED_BLUE);
  await page.getByRole('checkbox', { name: 'Show my picture behind Spotify' }).check();
  for (const width of [320, 480, 760, 1024, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    const spill = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(spill, `spill at ${String(width)}`).toBeLessThanOrEqual(0);
  }
});
