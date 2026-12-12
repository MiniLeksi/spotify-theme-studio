// Where things sit on a wide screen (owner, 2026-12-12): the preview stays in the middle whatever menu was opened, and
// every app theme is visible in Settings without scrolling.
import { expect, test, type Page } from '@playwright/test';
import { openScreen } from './nav';

test.use({ viewport: { width: 1920, height: 1000 } });

/** How far (px) the middle of what the preview card shows is from the middle of the card. */
const offCentre = (page: Page) =>
  page.locator('.stage-body').evaluate((body) => {
    const child = body.firstElementChild?.getBoundingClientRect();
    const box = body.getBoundingClientRect();
    return child ? Math.abs(child.left + child.width / 2 - (box.left + body.clientWidth / 2)) : Number.NaN;
  });

test('regression: the preview stays centred, and folding the Part editor brings the plain preview back', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page.getByText('Spicetify 2.46.7')).toBeVisible();
  expect(await offCentre(page)).toBeLessThan(2);

  await openScreen(page, 'Part editor');
  await expect(page.getByRole('button', { name: 'Compare' })).toHaveAttribute('aria-pressed', 'true');
  expect(await offCentre(page)).toBeLessThan(2);

  await page
    .getByRole('navigation', { name: 'Design menus' })
    .getByRole('button', { name: /^Part editor/ })
    .click();
  await expect(page.getByRole('button', { name: 'Compare' })).toHaveAttribute('aria-pressed', 'false');
  expect(await offCentre(page)).toBeLessThan(2);
});

test('Settings shows every app theme at once, in two columns, with text size above the welcome panel', async ({
  page,
}) => {
  await page.goto('/?start=settings');
  const cards = page.locator('.theme-card');
  await expect(cards.first()).toBeVisible();
  const boxes = await cards.evaluateAll((all) => all.map((el) => el.getBoundingClientRect().toJSON() as DOMRect));
  expect(new Set(boxes.map((b) => Math.round(b.x))).size).toBe(2);
  for (const card of await cards.all()) await expect(card).toBeInViewport({ ratio: 1 });

  const size = await page.getByRole('group', { name: 'Text size' }).boundingBox();
  const extras = await page.getByRole('group', { name: /welcome|extras|sounds/i }).boundingBox();
  expect(extras?.x).toBeCloseTo(size?.x ?? -1, 0);
  expect(extras?.y ?? 0).toBeGreaterThan(size?.y ?? 0);
});

test('the app themes all show without scrolling at the app’s normal window size too', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 820 }); // src-tauri/tauri.conf.json
  await page.goto('/?start=settings');
  await expect(page.locator('.theme-card').first()).toBeVisible();
  for (const card of await page.locator('.theme-card').all()) await expect(card).toBeInViewport({ ratio: 1 });
});
