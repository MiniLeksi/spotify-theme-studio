// "Spotify updated" banner (I-005 U-01) in real Edge: the fake PC `?pc=spotify-updated` has a newer Spotify than the one
// the last design was applied on.
import { expect, test } from '@playwright/test';

test('Spotify updated → a banner offers one-click re-apply, then goes away', async ({ page }) => {
  await page.goto('/?pc=spotify-updated&start=colour');
  await expect(page.getByText('Spicetify 2.46.7')).toBeVisible();
  await expect(page.getByText('Spotify updated itself, so your design is gone.')).toBeVisible();
  // No design was remembered in this fresh browser, so there is nothing to re-apply yet: the banner says what to do.
  await expect(page.getByText(/Pick a design and press Apply/)).toBeVisible();
  await page.getByRole('button', { name: 'Apply' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Done.' })).toBeVisible();
  // The apply was made on the new Spotify, so the banner has done its job.
  await expect(page.getByText('Spotify updated itself, so your design is gone.')).toHaveCount(0);
});

test('a healthy PC shows no banner', async ({ page }) => {
  await page.goto('/?start=colour');
  await expect(page.getByText('Spicetify 2.46.7')).toBeVisible();
  await expect(page.getByText('Spotify updated itself')).toHaveCount(0);
});
