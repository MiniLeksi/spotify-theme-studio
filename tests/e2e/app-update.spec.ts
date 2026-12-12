// Updating Morphfy JS Atelier itself (I-011 U-02) in real Edge: the fake PC `?pc=update-ready` has a newer version published.
import { expect, test } from '@playwright/test';

test('a newer version → banner → one click → "Updating…"', async ({ page }) => {
  await page.goto('/?pc=update-ready&start=colour');
  await expect(page.getByText('A new version of Morphfy JS Atelier is ready.')).toBeVisible();
  await page.getByRole('button', { name: 'Update now' }).click();
  await expect(page.getByText(/Updating… Morphfy JS Atelier will close/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Update now' })).toHaveCount(0);
});

test('Later hides the banner', async ({ page }) => {
  await page.goto('/?pc=update-ready&start=colour');
  await page.getByRole('button', { name: 'Later' }).click();
  await expect(page.getByText('A new version of Morphfy JS Atelier is ready.')).toHaveCount(0);
});

test('an up-to-date PC shows no banner', async ({ page }) => {
  await page.goto('/?start=colour');
  await expect(page.getByText('Spicetify 2.46.7')).toBeVisible();
  await expect(page.getByText('A new version of Morphfy JS Atelier is ready.')).toHaveCount(0);
});
