// Favourites (I-009 U-03): the owner's journey in a real browser, and the layout at small widths.
import { expect, test } from '@playwright/test';

test('star a font and a colour, filter to favourites, and they are still there after a reload', async ({ page }) => {
  await page.goto('/?start=parts');
  await page.getByRole('radio', { name: 'Song titles' }).check({ force: true });
  await page.getByRole('button', { name: 'Add Fraunces to favourites' }).click();
  await page.getByRole('checkbox', { name: 'Favourites only' }).check();
  await expect(page.getByRole('list', { name: 'Built in' }).getByRole('listitem')).toHaveCount(1);

  await page.goto('/?start=colour');
  const hex = await page.locator('input[type=color]').inputValue();
  await page.getByRole('button', { name: `Add ${hex} to favourites` }).click();
  await page.reload();
  await expect(page.getByRole('button', { name: `Remove ${hex} from favourites` })).toBeVisible();

  await page.goto('/?start=parts');
  await page.getByRole('radio', { name: 'Song titles' }).check({ force: true });
  await expect(page.getByRole('button', { name: 'Remove Fraunces from favourites' })).toBeVisible();
});

test('the stars can be reached and pressed with the keyboard', async ({ page }) => {
  await page.goto('/?start=colour');
  const hex = await page.locator('input[type=color]').inputValue();
  await page.getByRole('button', { name: `Add ${hex} to favourites` }).focus();
  await page.keyboard.press('Space');
  await expect(page.getByRole('button', { name: `Remove ${hex} from favourites` })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
});

test('nothing spills sideways with favourites at phone width', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  for (const view of ['colour', 'parts']) {
    await page.goto(`/?start=${view}`);
    await expect(page.getByText('Spicetify 2.46.7')).toBeVisible(); // measure the finished page, not a half-loaded one
    const spill = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(spill, view).toBeLessThanOrEqual(0);
  }
});
