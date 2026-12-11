// Glass menus (I-013): the owner's journey in a real browser. Pick Frosted glass, see the look-alike's menu turn see-through with a
// blur, move the sliders, pick Tinted, go back to Normal; the screenshot is saved for a look.
import { expect, test } from '@playwright/test';

test('Menus: Normal → Frosted glass → Tinted → Normal, and the look-alike menu follows', async ({ page }) => {
  await page.setViewportSize({ width: 1300, height: 900 });
  await page.goto('/?start=menus');
  await expect(page.getByText('Spicetify 2.46.7')).toBeVisible();
  const menu = page.locator('[data-testid="preview"] .sp-menu');
  const blur = () => menu.evaluate((el) => getComputedStyle(el).backdropFilter);
  const alpha = () => menu.evaluate((el) => getComputedStyle(el).backgroundColor);

  expect(await blur()).toBe('none');
  await page.getByRole('radio', { name: 'Frosted glass' }).check({ force: true });
  expect(await blur()).toBe('blur(14px)');
  expect(await alpha()).toMatch(/^rgba\(.*, 0\.55\)$/);
  await page.waitForTimeout(400); // let the button highlight finish fading before the picture
  await page.screenshot({ path: 'test-results/menus-frosted.png' });

  await page.getByRole('slider', { name: /^Blur/ }).fill('30');
  expect(await blur()).toBe('blur(30px)');
  await page.getByRole('slider', { name: /^See-through/ }).fill('60');
  expect(await alpha()).toMatch(/^rgba\(.*, 0\.4\)$/);

  await page.getByRole('radio', { name: 'Tinted' }).check({ force: true });
  expect(await blur()).toBe('none');
  await expect(page.getByRole('slider', { name: /^Blur/ })).toHaveCount(0);
  await page.waitForTimeout(400);
  await page.screenshot({ path: 'test-results/menus-tinted.png' });

  await page.getByRole('radio', { name: 'Normal' }).check({ force: true });
  await expect(page.getByRole('slider')).toHaveCount(0);
  expect(await blur()).toBe('none');
});
