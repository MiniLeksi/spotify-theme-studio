// The Icons screen (I-007 U-02) in real Edge: pick a pack, the samples appear, one icon can go back, and Apply works.
import { expect, test, type Page } from '@playwright/test';

/** The icons come in groups that open and close: opens one by its title. */
async function openGroup(page: Page, title: string): Promise<void> {
  const header = page.getByRole('button', { name: new RegExp(`^${title}`) });
  if ((await header.getAttribute('aria-expanded')) !== 'true') await header.click();
}
const openAllGroups = async (page: Page) => {
  for (const title of ['Player buttons', 'Save, queue and sound', 'Top and side', 'Desktop shortcut']) {
    await openGroup(page, title);
  }
};

test('regression: the Icons menu is short when it opens, and each group opens on a click', async ({ page }) => {
  // The owner: "optimize the icons menu because its hard to navigate" (2026-12-13). It was 3,700 px of big cards.
  await page.setViewportSize({ width: 1600, height: 860 });
  await page.goto('/?start=icons');
  await expect(page.getByText('Spicetify 2.46.7')).toBeVisible();
  const menu = page.locator('.icons-screen');
  const height = async () => (await menu.boundingBox())?.height ?? 0;
  expect(await height()).toBeLessThan(700);
  await openGroup(page, 'Save, queue and sound');
  await expect(page.getByRole('button', { name: 'Choose a picture for Volume' })).toBeVisible();
});

test('pick the Bold pack → every icon shows a sample → switch Play back → Apply says done', async ({ page }) => {
  await page.goto('/?start=icons');
  await expect(page.getByText('Spicetify 2.46.7')).toBeVisible();
  await page.getByRole('radio', { name: 'Bold' }).click();
  await expect(page.getByRole('radio', { name: 'Bold' })).toHaveAttribute('aria-checked', 'true');
  await openAllGroups(page);
  await expect(page.locator('.icon-sample:not(.icon-sample-empty)')).toHaveCount(14);
  await page.getByRole('checkbox', { name: 'Use a new Play icon' }).uncheck();
  await expect(page.getByText('Your own mix of icons.')).toBeVisible();
  await expect(page.locator('.icon-sample:not(.icon-sample-empty)')).toHaveCount(13);
  await page.getByRole('button', { name: 'Apply' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Done.' })).toBeVisible();
});

test('the Icons screen fits from 320 to 1440 px with no sideways spill', async ({ page }) => {
  await page.goto('/?start=icons');
  await page.getByRole('radio', { name: 'Solid' }).click();
  await openAllGroups(page);
  await page.getByRole('button', { name: 'Choose a picture for Play' }).click();
  for (const width of [320, 600, 1024, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    const spill = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(spill, `width ${String(width)}`).toBeLessThanOrEqual(0);
  }
});

test('upload an SVG for Play, and find a free icon online for the heart', async ({ page }) => {
  await page.goto('/?start=icons');
  await expect(page.getByText('Spicetify 2.46.7')).toBeVisible();
  await page.getByRole('button', { name: 'Choose a picture for Play' }).click();
  await page.getByLabel('Upload a photo or a picture (JPG, PNG, WebP or SVG)').setInputFiles({
    name: 'mine.svg',
    mimeType: 'image/svg+xml',
    buffer: Buffer.from('<svg viewBox="0 0 24 24"><path d="M3 3h18v18H3z"/></svg>'),
  });
  await expect(page.getByText(/The icon is in your design/)).toBeVisible();
  await openGroup(page, 'Save, queue and sound');
  await page.getByRole('button', { name: 'Choose a picture for Save (heart / plus)' }).click();
  await page.getByRole('textbox', { name: 'Search free icons online' }).fill('heart');
  await page.getByRole('button', { name: 'Search', exact: true }).click();
  await page.getByRole('button', { name: 'Use mdi:heart', exact: true }).click();
  await expect(page.getByText(/The icon is in your design/)).toBeVisible();
  await page.getByRole('button', { name: 'Apply' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Done. Spotify restarted' })).toBeVisible();
});

test('a script hidden in an SVG is refused', async ({ page }) => {
  await page.goto('/?start=icons');
  await page.getByRole('button', { name: 'Choose a picture for Play' }).click();
  await page.getByLabel('Upload a photo or a picture (JPG, PNG, WebP or SVG)').setInputFiles({
    name: 'evil.svg',
    mimeType: 'image/svg+xml',
    buffer: Buffer.from('<svg viewBox="0 0 1 1"><script>alert(1)</script></svg>'),
  });
  await expect(page.getByText(/That SVG can’t be used because/)).toBeVisible();
});

test('the Spotify shortcut can be made and removed (real canvas, fake PC)', async ({ page }) => {
  await page.goto('/?start=icons');
  await expect(page.getByText('Spicetify 2.46.7')).toBeVisible();
  await openGroup(page, 'Desktop shortcut');
  await expect(page.getByText(/may still show Spotify’s own icon/)).toBeVisible();
  await page.getByRole('button', { name: 'Make a Spotify shortcut with this icon' }).click();
  await expect(page.getByText(/Look for “Spotify \(Morphfy JS Atelier\)”/)).toBeVisible();
  await page.getByRole('button', { name: 'Remove my shortcut' }).click();
  await expect(page.getByText(/My shortcut is gone/)).toBeVisible();
});

test('regression: pressing Your picture brings the upload box into sight', async ({ page }) => {
  // It opens below sixteen cards in a narrow column: without moving there, the button looked as if it did nothing.
  await page.goto('/?start=icons');
  await expect(page.getByText('Spicetify 2.46.7')).toBeVisible();
  await openGroup(page, 'Desktop shortcut');
  await expect(page.getByText('Choose a picture…')).toBeInViewport();
});

/** A PNG drawn by the browser: a shape on a see-through background, so it is not a "photo". */
async function cutOut(page: Page, colours: readonly string[]): Promise<Buffer> {
  const base64 = await page.evaluate((fills) => {
    const canvas = document.createElement('canvas');
    canvas.width = 500;
    canvas.height = 500;
    const context = canvas.getContext('2d');
    if (!context) return '';
    fills.forEach((fill, i) => {
      context.fillStyle = fill;
      context.beginPath();
      context.arc(250, 250, 230 - i * 90, 0, Math.PI * 2);
      context.fill();
    });
    return canvas.toDataURL('image/png').split(',')[1] ?? '';
  }, colours);
  return Buffer.from(base64, 'base64');
}

test('regression: a picture with see-through parts keeps its colours; a black drawing takes the button colour', async ({
  page,
}) => {
  // The owner: "why is it only making it a outline of the photo i choose" (2026-12-13).
  await page.goto('/?start=icons');
  await expect(page.getByText('Spicetify 2.46.7')).toBeVisible();
  const upload = page.getByLabel('Upload a photo or a picture (JPG, PNG, WebP or SVG)');
  const play = page.locator('[data-testid="preview"] [data-icon="play"]');
  await page.getByRole('button', { name: 'Choose a picture for Play' }).click();

  await upload.setInputFiles({
    name: 'me.png',
    mimeType: 'image/png',
    buffer: await cutOut(page, ['#e01010', '#1030e0']),
  });
  await expect(play.first()).toHaveAttribute('data-custom', 'picture');
  await expect(page.locator('.icon-sample-picture')).toHaveCount(1);
  await expect(page.locator('.icon-sample-picture')).toHaveCSS('mask-image', 'none');

  await upload.setInputFiles({ name: 'mark.png', mimeType: 'image/png', buffer: await cutOut(page, ['#000000']) });
  await expect(play.first()).toHaveAttribute('data-custom', 'mask');
  await expect(page.locator('.icon-sample-picture')).toHaveCount(0);
});

test('regression: a row that cannot be changed reads across, not one letter per line', async ({ page }) => {
  // The owner: "what is this now playing thats not available and why is it vertical text" (2026-12-13).
  await page.setViewportSize({ width: 1600, height: 860 });
  await page.goto('/?start=icons');
  await openAllGroups(page);
  for (const name of ['Your Library', 'Now Playing view']) {
    const box = await page.getByText(name, { exact: true }).boundingBox();
    expect(box?.width, name).toBeGreaterThan(60);
    expect(box?.height, name).toBeLessThan(45);
  }
});

test('regression: the box says which picture you picked, not “No file chosen”', async ({ page }) => {
  await page.goto('/?start=icons');
  await expect(page.getByText('Spicetify 2.46.7')).toBeVisible();
  await page.getByRole('button', { name: 'Choose a picture for Play' }).click();
  const chooser = page.waitForEvent('filechooser');
  await page.getByText('Choose a picture…').click();
  await (
    await chooser
  ).setFiles({
    name: 'mine.svg',
    mimeType: 'image/svg+xml',
    buffer: Buffer.from('<svg viewBox="0 0 24 24"><path d="M3 3h18v18H3z"/></svg>'),
  });
  await expect(page.getByText('Chosen: mine.svg')).toBeVisible();
  // The browser's own control, with its "No file chosen", is not drawn.
  expect((await page.locator('input[type="file"]').boundingBox())?.width ?? 0).toBeLessThanOrEqual(1);
});
