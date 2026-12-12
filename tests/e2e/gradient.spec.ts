// Owner journey (I-017): switch a gradient on, see it in the look-alike; pick a palette template and an app theme.
import { expect, test } from '@playwright/test';

test('a gradient shows behind the look-alike, and a palette template and app theme bring theirs', async ({ page }) => {
  await page.goto('/');
  const menus = page.getByRole('navigation', { name: 'Design menus' });
  const wall = page.getByTestId('preview').getByTestId('preview-wallpaper');

  await menus.getByRole('button', { name: /^Gradient/ }).click();
  await expect(wall).toHaveCount(0);
  await page.getByRole('radio', { name: 'On' }).check({ force: true });
  await expect(wall).toHaveCSS('background-image', /^linear-gradient\(160deg/);

  await menus.getByRole('button', { name: /^Templates/ }).click();
  await page
    .getByRole('listitem', { name: 'Template Tokyo Night' })
    .getByRole('button', { name: 'Use this template' })
    .click();
  await expect(wall).toHaveCSS('background-image', /rgb\(19, 15, 64\)/);

  await page.getByRole('button', { name: 'Settings' }).click();
  await page.getByRole('radio', { name: /^Tokyo Night/ }).check({ force: true });
  await expect(page.locator('.desk')).toHaveCSS('background-image', /rgb\(19, 15, 64\)/);
});
