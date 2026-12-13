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

for (const [width, height] of [
  [1920, 970],
  [1600, 860],
  [1280, 720],
] as const) {
  test(`regression: the compare slider sits below the preview, not behind it (${String(width)}×${String(height)})`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/');
    await page.getByRole('button', { name: 'Compare' }).click();
    await page.getByRole('radio', { name: 'Slider' }).check();
    const gap = await page.evaluate(() => {
      const bottoms = [...document.querySelectorAll('.slider-layers .spotify')].map(
        (preview) => preview.getBoundingClientRect().bottom,
      );
      return (document.querySelector('.slider-handle')?.getBoundingClientRect().top ?? 0) - Math.max(...bottoms);
    });
    // The preview's frame is a 6 px ring outside its box: the slider must clear that too.
    expect(gap).toBeGreaterThanOrEqual(8);
  });
}

test('looking at a saved design: it shows in the middle, the preview does not jump, and it goes away', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1600, height: 900 });
  await page.goto('/?start=designs');
  await page.getByRole('textbox', { name: 'Name' }).fill('Green one');
  await page.getByRole('button', { name: 'Save design' }).click();
  const picture = page.getByRole('button', { name: 'Show "Green one" in the preview' });
  // The small picture is scaled to its card, not cut off and not spilling out of it.
  const inside = await picture.evaluate((button) => {
    const card = button.getBoundingClientRect();
    const drawn = button.querySelector('.spotify')?.getBoundingClientRect();
    return drawn ? Math.abs(drawn.width - card.width) : 999;
  });
  expect(inside).toBeLessThanOrEqual(2);
  await page.mouse.move(0, 0);
  const top = async (testId: string) => (await page.getByTestId(testId).boundingBox())?.y ?? 0;
  const before = await top('preview');
  await picture.hover();
  await expect(page.getByTestId('preview-peek')).toBeVisible();
  await expect(page.getByTestId('preview')).toBeHidden();
  expect(await top('preview-peek')).toBeCloseTo(before, 0);
  await page.mouse.move(0, 0);
  await expect(page.getByTestId('preview-peek')).toHaveCount(0);
  await expect(page.getByTestId('preview')).toBeVisible();
});

test('only the saved design pictures on screen are drawn, and one scrolled to appears', async ({ page }) => {
  await page.setViewportSize({ width: 1600, height: 900 });
  await page.goto('/?start=designs');
  for (let i = 1; i <= 12; i++) {
    await page.getByRole('textbox', { name: 'Name' }).fill(`Design ${String(i)}`);
    await page.getByRole('button', { name: 'Save design' }).click();
  }
  await expect(page.getByRole('listitem', { name: 'Design 12' })).toBeVisible();
  const drawn = () => page.locator('[data-testid="design-mini"]').count();
  expect(await drawn()).toBeLessThan(12);
  // The oldest is at the bottom.
  await page.getByRole('listitem', { name: 'Design 1', exact: true }).scrollIntoViewIfNeeded();
  await expect(
    page.getByRole('listitem', { name: 'Design 1', exact: true }).locator('[data-testid="design-mini"]'),
  ).toHaveCount(1);
});
