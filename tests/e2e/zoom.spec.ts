// Zoom and the resizable left panel (I-010) in a real browser. (The real app zooms its webview, tested in the system
// tests; a plain page zooms itself with CSS, which is what is checked here.)
import { expect, test, type Page } from '@playwright/test';

const width = async (page: Page, name: string) =>
  (await page.getByRole('button', { name, exact: true }).boundingBox())?.width ?? 0;
/** How tall an element really is on screen: it grows with the text. */
const height = async (page: Page, selector: string) =>
  (await page.locator(selector).first().boundingBox())?.height ?? 0;

test('the + button makes everything bigger (buttons too), − smaller, and the percent goes back to 100 %', async ({
  page,
}) => {
  await page.goto('/?start=colour');
  await page.getByRole('heading', { level: 1 }).click(); // skip the welcome
  const before = await width(page, 'Apply');
  await page.getByRole('button', { name: 'Zoom in', exact: true }).click();
  await page.getByRole('button', { name: 'Zoom in', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Zoom back to 100 %' })).toHaveText('125 %');
  expect(await width(page, 'Apply')).toBeGreaterThan(before * 1.2);
  await page.getByRole('button', { name: 'Zoom out', exact: true }).click();
  await page.getByRole('button', { name: 'Zoom out', exact: true }).click();
  await page.getByRole('button', { name: 'Zoom out', exact: true }).click();
  expect(await width(page, 'Apply')).toBeLessThan(before);
  await page.getByRole('button', { name: 'Zoom back to 100 %' }).click();
  expect(Math.abs((await width(page, 'Apply')) - before)).toBeLessThan(1);
});

test('the zoom is remembered after a reload', async ({ page }) => {
  await page.goto('/?start=colour');
  await page.getByRole('heading', { level: 1 }).click();
  await page.getByRole('button', { name: 'Zoom in', exact: true }).click();
  await page.reload();
  await expect(page.getByRole('button', { name: 'Zoom back to 100 %' })).toHaveText('110 %');
});

test('Ctrl and + / − / 0 zoom from the keyboard', async ({ page }) => {
  await page.goto('/?start=colour');
  await page.getByRole('heading', { level: 1 }).click();
  await page.keyboard.press('Control+=');
  await expect(page.getByRole('button', { name: 'Zoom back to 100 %' })).toHaveText('110 %');
  await page.keyboard.press('Control+-');
  await page.keyboard.press('Control+-');
  await expect(page.getByRole('button', { name: 'Zoom back to 100 %' })).toHaveText('90 %');
  await page.keyboard.press('Control+0');
  await expect(page.getByRole('button', { name: 'Zoom back to 100 %' })).toHaveText('100 %');
});

test('dragging the edge of the left panel really widens it: text only a little bigger, long text spreads onto fewer rows, the preview narrower, no spill', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1200, height: 800 });
  await page.goto('/?start=menus');
  await page.getByRole('heading', { level: 1 }).click();
  const panel = page.locator('.dock');
  const before = (await panel.boundingBox())?.width ?? 0;
  const titleBefore = await height(page, '.dock-title');
  const hint = '.menus-panel p'; // a sentence that wraps onto several rows in a narrow panel
  const hintBefore = await height(page, hint);
  const previewBefore = (await page.getByTestId('preview').boundingBox())?.width ?? 0;

  const edge = page.getByRole('separator', { name: 'Resize the left panel' });
  const box = await edge.boundingBox();
  expect(box).not.toBeNull();
  const y = (box?.y ?? 0) + 100;
  await page.mouse.move((box?.x ?? 0) + 4, y);
  await page.mouse.down();
  await page.mouse.move(520, y, { steps: 6 });
  await page.mouse.up();

  const after = (await panel.boundingBox())?.width ?? 0;
  expect(after).toBeGreaterThan(before + 150);
  const titleAfter = await height(page, '.dock-title');
  expect(titleAfter).toBeGreaterThan(titleBefore); // the text grows a little ...
  expect(titleAfter).toBeLessThan(titleBefore * 1.4);
  // ... but the sentence really spreads onto fewer rows (its height, with the little text growth taken out, shrinks).
  const growth = titleAfter / titleBefore;
  expect((await height(page, hint)) / growth).toBeLessThan(hintBefore * 0.75);
  expect((await page.getByTestId('preview').boundingBox())?.width ?? 0).toBeLessThan(previewBefore);
  const spill = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(spill).toBeLessThanOrEqual(0);

  await page.reload();
  await page.getByRole('heading', { level: 1 }).click();
  expect(Math.abs(((await panel.boundingBox())?.width ?? 0) - after)).toBeLessThan(2);
  await page.getByRole('separator', { name: 'Resize the left panel' }).dblclick();
  expect(Math.abs(((await panel.boundingBox())?.width ?? 0) - before)).toBeLessThan(2);
});

test('the left panel can be resized with the keyboard in the part editor, and the font list still fits', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1100, height: 800 });
  await page.goto('/?start=parts');
  await page.getByRole('heading', { level: 1 }).click();
  const edge = page.getByRole('separator', { name: 'Resize the left panel' });
  await edge.focus();
  for (let i = 0; i < 6; i += 1) await page.keyboard.press('Shift+ArrowRight');
  await expect(edge).toHaveAttribute('aria-valuenow', '548');
  const spill = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(spill).toBeLessThanOrEqual(0);
});

test('at phone width the edge is hidden and the panel stacks as before; zoomed in and widest at 1024 nothing spills', async ({
  page,
}) => {
  await page.setViewportSize({ width: 600, height: 800 });
  await page.goto('/?start=colour');
  await page.getByRole('heading', { level: 1 }).click();
  await expect(page.getByRole('separator', { name: 'Resize the left panel' })).toBeHidden();

  await page.setViewportSize({ width: 1024, height: 800 });
  const edge = page.getByRole('separator', { name: 'Resize the left panel' });
  await edge.focus();
  await page.keyboard.press('End');
  await page.getByRole('button', { name: 'Zoom in', exact: true }).click();
  const spill = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(spill).toBeLessThanOrEqual(0);
});

test('the small line on the welcome is in the plain app font', async ({ page }) => {
  await page.addInitScript(() => {
    window.localStorage.setItem('theme-studio.settings', JSON.stringify({ font: 'typewriter' }));
  });
  await page.goto('/');
  const family = await page.locator('.welcome-to').evaluate((el) => getComputedStyle(el).fontFamily);
  expect(family).toContain('Consolas'); // the app font from Settings
  expect(family).not.toContain('Pinyon');
});

test("the welcome wears the program's theme colours, in script lettering, with no drips", async ({ page }) => {
  await page.addInitScript(() => {
    window.localStorage.setItem('theme-studio.settings', JSON.stringify({ theme: 'blood-moon', font: 'typewriter' }));
  });
  await page.goto('/');
  const words = page.locator('.welcome-text');
  await expect(words).toHaveText('Welcome Johnny');
  await expect(page.locator('.drip')).toHaveCount(0);
  await expect(words).toHaveCSS('color', 'rgb(241, 223, 227)'); // Blood moon's text colour (--desk-text)
  expect(await words.evaluate((el) => getComputedStyle(el).fontFamily)).toContain('Ballet');
  // The lettering really is there, not a stand-in (it ships inside the app).
  expect(await page.evaluate(() => document.fonts.check('40px Ballet'))).toBe(true);
  expect(
    await page.evaluate(() => [...document.fonts].some((f) => f.family.includes('Ballet') && f.status === 'loaded')),
  ).toBe(true);
});
