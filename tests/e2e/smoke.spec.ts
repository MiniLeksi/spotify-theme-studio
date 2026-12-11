// Smoke journey (I-002 U-08): the UI loads in a real browser and shows the app's name.
import { expect, test } from '@playwright/test';

test('the app opens and shows "Theme Studio"', async ({ page }) => {
  await page.goto('/?start=colour');
  await expect(page).toHaveTitle('Theme Studio');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Theme Studio');
});
