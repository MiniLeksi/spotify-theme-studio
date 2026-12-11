// Environment guide (I-005 U-04) in real Edge with the fake PCs.
import { expect, test } from '@playwright/test';

const guide = (page: import('@playwright/test').Page) => page.getByRole('region', { name: 'Let’s get Spotify ready' });

test('Spicetify missing → the guide covers the app with steps and the command; Continue shows the app', async ({
  page,
}) => {
  await page.goto('/?pc=spicetify-missing&start=colour');
  await expect(guide(page)).toBeVisible();
  await expect(guide(page).getByText('Install Spicetify')).toBeVisible();
  await expect(guide(page).getByText(/install\.ps1/)).toBeVisible();
  // It really covers the page: the Apply button underneath cannot be reached.
  const box = await guide(page).boundingBox();
  const viewport = page.viewportSize();
  expect(box && viewport && box.width >= viewport.width - 1).toBe(true);
  await page.getByRole('button', { name: 'Continue without applying' }).click();
  await expect(guide(page)).toHaveCount(0);
});

test('Microsoft Store Spotify and no Spotify each get their own steps', async ({ page }) => {
  await page.goto('/?pc=store-spotify&start=colour');
  await expect(guide(page).getByText('Switch to the desktop version of Spotify')).toBeVisible();
  await page.goto('/?pc=no-spotify&start=colour');
  await expect(guide(page).getByText('Install Spotify')).toBeVisible();
  await expect(guide(page).getByText('Install Spicetify')).toBeVisible();
});

test('a healthy PC never sees the guide', async ({ page }) => {
  await page.goto('/?start=colour');
  await expect(page.getByText('Spicetify 2.46.7')).toBeVisible();
  await expect(guide(page)).toHaveCount(0);
});
