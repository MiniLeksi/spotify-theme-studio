// Templates and mixing (I-003): the owner's journeys in a real browser (fake PC behind it).
import { expect, test, type Page } from '@playwright/test';
import { openScreen } from './nav';

const WIDTHS = [320, 480, 760, 1024, 1440] as const;

async function sideways(page: Page): Promise<number> {
  return page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
}

test('the gallery shows fourteen templates; using one changes the preview, mixing keeps the rest', async ({ page }) => {
  await page.goto('/?start=templates');
  await expect(page.locator('.template-grid > li')).toHaveCount(14);

  const button = () =>
    page
      .getByTestId('preview')
      .locator('[data-part="play-button"]')
      .first()
      .evaluate((el) => getComputedStyle(el).backgroundColor);
  await page
    .getByRole('listitem', { name: 'Template Ember' })
    .getByRole('button', { name: 'Use this template' })
    .click();
  await openScreen(page, 'One colour'); // the note and the template's name are in the colour menu
  await expect(page.getByText('Based on the template "Ember"')).toBeVisible();
  const ember = await button();

  await openScreen(page, 'Templates');
  await page
    .getByRole('listitem', { name: 'Template Ocean' })
    .getByRole('button', { name: 'Just its colours' })
    .click();
  const ocean = await button();
  expect(ocean).not.toBe(ember);
});

test('copying one part from a template shows three versions first, then changes the preview', async ({ page }) => {
  await page.goto('/?start=parts');
  await page.getByRole('radio', { name: 'Big headings' }).check({ force: true });
  await page
    .getByRole('combobox', { name: "Copy this part's style from a template" })
    .selectOption({ label: 'Sakura' });
  await expect(page.getByText("Sakura's version")).toBeVisible();
  await expect(page.getByText('Yours now')).toBeVisible();
  await expect(page.getByText('After copying')).toBeVisible();
  await page.getByRole('button', { name: 'Copy it' }).click();
  const heading = page.getByTestId('preview').locator('[data-part="big-headings"]').first();
  await expect(heading).toHaveCSS('font-family', /Playfair/);
});

test('the gallery fits from 320 to 1440 px, also with large text and a gothic theme', async ({ page }) => {
  await page.goto('/?start=settings');
  await page.getByRole('radio', { name: 'Large' }).check({ force: true });
  await page.getByRole('radio', { name: /Crypt/ }).check({ force: true });
  await openScreen(page, 'Templates');
  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: 800 });
    expect(await sideways(page), `gallery: spill at ${String(width)}`).toBeLessThanOrEqual(0);
  }
});
