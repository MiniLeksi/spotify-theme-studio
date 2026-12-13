// The window itself, in real Edge: the page never scrolls past the app, the compare switches never overlap, Apply grows
// under the cursor and the app says which version it is (owner, 2026-12-13).
import { expect, test } from '@playwright/test';
import { openScreen } from './nav';

const MENUS = [
  'One colour',
  'Photo',
  'Templates',
  'Part editor',
  'Icons',
  'Menus',
  'Buttons',
  'Gradient',
  'My designs',
];

test('regression: with every menu open the page itself still cannot scroll', async ({ page }) => {
  await page.setViewportSize({ width: 1600, height: 860 });
  await page.goto('/');
  await expect(page.getByText('Spicetify 2.46.7')).toBeVisible();
  for (const menu of MENUS) await openScreen(page, menu);
  const past = () =>
    page.evaluate(() => (document.scrollingElement?.scrollHeight ?? 0) - document.documentElement.clientHeight);
  expect(await past()).toBeLessThanOrEqual(0);
});

for (const [width, textSize] of [
  [1024, 'normal'],
  [1280, 'large'],
  [1600, 'large'],
] as const) {
  test(`regression: the compare switches never overlap (${String(width)} px, ${textSize} text)`, async ({ page }) => {
    await page.addInitScript((size) => {
      localStorage.setItem('theme-studio.settings', JSON.stringify({ textSize: size }));
    }, textSize);
    await page.setViewportSize({ width, height: 860 });
    await page.goto('/');
    await page.getByRole('button', { name: 'Compare' }).click();
    await page.getByRole('radio', { name: 'Slider' }).check();
    const crowded = await page.evaluate(() =>
      [...document.querySelectorAll<HTMLElement>('.compare-bar .segment')]
        .filter((segment) => segment.scrollWidth > segment.clientWidth)
        .map((segment) => segment.textContent),
    );
    expect(crowded).toEqual([]);
  });
}

test('Apply grows a little while the cursor is on it', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText('Spicetify 2.46.7')).toBeVisible();
  const apply = page.getByRole('button', { name: 'Apply', exact: true });
  await expect(apply).toBeEnabled();
  const width = async () => (await apply.boundingBox())?.width ?? 0;
  const before = await width();
  await apply.hover();
  await expect.poll(width).toBeGreaterThan(before * 1.03);
});

test('the app says which version it is, beside Spotify’s and Spicetify’s', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('contentinfo').getByText(/^Morphfy JS Atelier \d+\.\d+\.\d+$/)).toBeVisible();
});
