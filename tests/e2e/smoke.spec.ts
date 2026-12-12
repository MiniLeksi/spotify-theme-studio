// Smoke journey (I-002 U-08): the UI loads in a real browser and shows the app's name.
import { expect, test } from '@playwright/test';

test('the app opens and shows "Morphfy JS"', async ({ page }) => {
  await page.goto('/?start=colour');
  await expect(page).toHaveTitle('Morphfy JS');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Morphfy JS');
});
