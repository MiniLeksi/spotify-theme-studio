// Home and My designs (I-009): the owner's journeys in a real browser (fake PC behind it).
import { expect, test, type Page } from '@playwright/test';

const WIDTHS = [320, 480, 760, 1024, 1440] as const;

async function sideways(page: Page): Promise<number> {
  return page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
}

test('the app opens on Home, not on the colour picker', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'What shall we make today?' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Your colour' })).toBeHidden();
  await expect(page.getByRole('button', { name: 'Home', exact: true })).toHaveAttribute('aria-current', 'page');
});

test('journey: make a colour, save it as "Violet night", switch away, apply it again from My designs', async ({
  page,
}) => {
  await page.goto('/');
  const doors = page.getByRole('navigation', { name: 'Where to' });
  await doors.getByRole('button', { name: /New design from a colour/ }).click();
  await page.locator('input[type=color]').fill('#8b5cf6');
  await page.getByRole('button', { name: 'My designs', exact: true }).click();
  await page.getByRole('textbox', { name: 'Name' }).fill('Violet night');
  await page.getByRole('button', { name: 'Save design' }).click();
  await expect(page.getByText('Saved as "Violet night".')).toBeVisible();

  // Change the colour, then come back and apply the saved one.
  await page.getByRole('button', { name: 'One colour', exact: true }).click();
  await page.locator('input[type=color]').fill('#ff0000');
  await page.getByRole('button', { name: 'My designs', exact: true }).click();
  const card = page.getByRole('listitem', { name: 'Violet night' });
  await card.getByRole('button', { name: 'Apply' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Done.' })).toBeVisible();

  // Home now offers it as the last applied design.
  await page.getByRole('button', { name: 'Home', exact: true }).click();
  await expect(page.getByText('Violet night')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Apply again' })).toBeVisible();

  // Rename, then delete (asks first).
  await page.getByRole('button', { name: 'My designs', exact: true }).click();
  await card.getByRole('button', { name: 'Rename' }).click();
  await card.getByRole('textbox').fill('Violet day');
  await card.getByRole('button', { name: 'Save name' }).click();
  const renamed = page.getByRole('listitem', { name: 'Violet day' });
  await renamed.getByRole('button', { name: 'Delete' }).click();
  await expect(renamed.getByText('Delete "Violet day" for good?')).toBeVisible();
  await renamed.getByRole('button', { name: 'Yes, delete' }).click();
  await expect(renamed).toHaveCount(0);
});

test('Home and My designs fit from 320 to 1440 px, also with large text and a gothic theme', async ({ page }) => {
  await page.goto('/?start=settings');
  await page.getByRole('radio', { name: 'Large' }).check({ force: true });
  await page.getByRole('radio', { name: /Blood moon/ }).check({ force: true });
  await page.getByRole('button', { name: 'My designs', exact: true }).click();
  for (const name of ['Alpha one', 'Beta two', 'Gamma three']) {
    await page.getByRole('textbox', { name: 'Name' }).fill(name);
    await page.getByRole('button', { name: 'Save design' }).click();
    await expect(page.getByText(`Saved as "${name}".`)).toBeVisible();
  }
  for (const view of ['My designs', 'Home']) {
    await page.getByRole('button', { name: view, exact: true }).click();
    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: 800 });
      expect(await sideways(page), `${view}: spill at ${String(width)}`).toBeLessThanOrEqual(0);
    }
  }
});
