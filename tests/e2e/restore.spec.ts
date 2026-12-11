// Restore original Spotify (I-005 U-02) in real Edge with the fake PC.
import { expect, test } from '@playwright/test';

test('My designs → Restore original Spotify → confirm → plain success', async ({ page }) => {
  await page.goto('/?start=designs');
  await expect(page.getByText('Spicetify 2.46.7')).toBeVisible();
  await page.getByRole('button', { name: 'Restore original Spotify' }).click();
  await expect(page.getByText(/restarts it, so your music stops/)).toBeVisible();
  await page.getByRole('button', { name: 'Not now' }).click();
  await expect(page.getByText(/restarts it, so your music stops/)).toHaveCount(0);
  await page.getByRole('button', { name: 'Restore original Spotify' }).click();
  await page.getByRole('button', { name: 'Yes, restore' }).click();
  await expect(page.getByText('Done. Spotify is back to normal.')).toBeVisible();
});
