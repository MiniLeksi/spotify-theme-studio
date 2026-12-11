// The Icons screen (I-007 U-02) in real Edge: pick a pack, the samples appear, one icon can go back, and Apply works.
import { expect, test } from '@playwright/test';

test('pick the Bold pack → every icon shows a sample → switch Play back → Apply says done', async ({ page }) => {
  await page.goto('/?start=icons');
  await expect(page.getByText('Spicetify 2.46.7')).toBeVisible();
  await page.getByRole('radio', { name: 'Bold' }).click();
  await expect(page.getByRole('radio', { name: 'Bold' })).toHaveAttribute('aria-checked', 'true');
  await expect(page.locator('.icon-sample:not(.icon-sample-empty)')).toHaveCount(15);
  await page.getByRole('checkbox', { name: 'Use a new Play icon' }).uncheck();
  await expect(page.getByText('Your own mix of icons.')).toBeVisible();
  await expect(page.locator('.icon-sample:not(.icon-sample-empty)')).toHaveCount(14);
  await page.getByRole('button', { name: 'Apply' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Done.' })).toBeVisible();
});

test('the Icons screen fits from 320 to 1440 px with no sideways spill', async ({ page }) => {
  await page.goto('/?start=icons');
  await page.getByRole('radio', { name: 'Solid' }).click();
  for (const width of [320, 600, 1024, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    const spill = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(spill, `width ${String(width)}`).toBeLessThanOrEqual(0);
  }
});
