// The studio page and My designs (I-009, reworked by I-015): the owner's journeys in a real browser (fake PC behind it).
import { expect, test, type Page } from '@playwright/test';
import { openScreen } from './nav';

const WIDTHS = [320, 480, 760, 1024, 1440] as const;

async function sideways(page: Page): Promise<number> {
  return page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
}

test('the app opens on the studio: every menu folded, the Spotify preview already showing', async ({ page }) => {
  await page.goto('/');
  const menus = page.getByRole('navigation', { name: 'Design menus' });
  for (const name of ['One colour', 'Photo', 'Templates', 'Part editor', 'Icons', 'Menus', 'My designs'])
    await expect(menus.getByRole('button', { name, exact: true })).toHaveAttribute('aria-expanded', 'false');
  await expect(page.getByRole('img', { name: /Preview of Spotify/ })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Your colour' })).toBeHidden();
  await expect(page.getByRole('button', { name: 'Home', exact: true })).toHaveAttribute('aria-current', 'page');
});

test('journey: two menus open at once, and the one preview shows both changes', async ({ page }) => {
  await page.goto('/');
  await openScreen(page, 'One colour');
  await page.locator('input[type=color]').fill('#ff7a1a');
  await openScreen(page, 'Menus');
  await page
    .getByRole('group', { name: 'Menu style' })
    .getByRole('radio', { name: 'Frosted glass' })
    .check({ force: true });
  const preview = page.getByTestId('preview');
  await expect(preview).toHaveCSS('--spice-button', '#ff7a1a');
  await expect(preview.locator('.sp-menu')).toHaveAttribute('data-glass', 'frosted');
  // Fold both: the preview keeps every change.
  const menus = page.getByRole('navigation', { name: 'Design menus' });
  await menus.getByRole('button', { name: 'One colour', exact: true }).click();
  await menus.getByRole('button', { name: 'Menus', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Your colour' })).toBeHidden();
  await expect(preview).toHaveCSS('--spice-button', '#ff7a1a');
  await expect(preview.locator('.sp-menu')).toHaveAttribute('data-glass', 'frosted');
});

test('journey: make a colour, save it as "Violet night", switch away, apply it again from My designs', async ({
  page,
}) => {
  await page.goto('/');
  await openScreen(page, 'One colour');
  await page.locator('input[type=color]').fill('#8b5cf6');
  await openScreen(page, 'My designs');
  await page.getByRole('textbox', { name: 'Name' }).fill('Violet night');
  await page.getByRole('button', { name: 'Save design' }).click();
  await expect(page.getByText('Saved as "Violet night".')).toBeVisible();

  // Change the colour, then come back and apply the saved one.
  await openScreen(page, 'One colour');
  await page.locator('input[type=color]').fill('#ff0000');
  await openScreen(page, 'My designs');
  const card = page.getByRole('listitem', { name: 'Violet night' });
  await card.getByRole('button', { name: 'Apply' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Done.' })).toBeVisible();

  // The top of My designs offers it as the last applied design.
  await expect(page.getByLabel('Last applied').getByText('Violet night')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Apply again' })).toBeVisible();

  // Rename, then delete (asks first).
  await openScreen(page, 'My designs');
  await card.getByRole('button', { name: 'Rename' }).click();
  await card.getByRole('textbox').fill('Violet day');
  await card.getByRole('button', { name: 'Save name' }).click();
  const renamed = page.getByRole('listitem', { name: 'Violet day' });
  await renamed.getByRole('button', { name: 'Delete' }).click();
  await expect(renamed.getByText('Delete "Violet day" for good?')).toBeVisible();
  await renamed.getByRole('button', { name: 'Yes, delete' }).click();
  await expect(renamed).toHaveCount(0);
});

test('The studio with every menu open fits from 320 to 1440 px, also with large text and a gothic theme', async ({
  page,
}) => {
  await page.goto('/?start=settings');
  await page.getByRole('radio', { name: 'Large' }).check({ force: true });
  await page.getByRole('radio', { name: /Blood moon/ }).check({ force: true });
  await openScreen(page, 'My designs');
  for (const name of ['Alpha one', 'Beta two', 'Gamma three']) {
    await page.getByRole('textbox', { name: 'Name' }).fill(name);
    await page.getByRole('button', { name: 'Save design' }).click();
    await expect(page.getByText(`Saved as "${name}".`)).toBeVisible();
  }
  for (const name of ['One colour', 'Photo', 'Templates', 'Part editor', 'Icons', 'Menus'])
    await openScreen(page, name);
  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: 800 });
    expect(await sideways(page), `studio: spill at ${String(width)}`).toBeLessThanOrEqual(0);
  }
});

test("regression: the program's own colours (open menu, Apply, glow) do not change when a Spotify colour is picked", async ({
  page,
}) => {
  await page.goto('/?start=colour');
  // Colours ease in over 180 ms; measure the settled values, not a frame in the middle of a transition.
  await page.addStyleTag({ content: '*, *::before, *::after { transition: none !important; }' });
  const look = () =>
    page.evaluate(() => {
      const css = (sel: string, prop: 'backgroundImage' | 'boxShadow' | 'backgroundColor') =>
        getComputedStyle(document.querySelector(sel) as Element)[prop];
      return [
        css('.dock-section-open .dock-toggle', 'backgroundImage'),
        css('.apply', 'backgroundImage'),
        css('.apply', 'boxShadow'),
        css('.desk', 'backgroundImage'),
        css('.stage', 'backgroundImage'),
      ];
    });
  const before = await look();
  await page.locator('input[type=color]').fill('#ff7a1a');
  expect(await look()).toEqual(before);
});

test('My designs: clicking a saved design shows it in the preview, and a change can be saved back into it', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1300, height: 900 });
  await page.goto('/?start=colour');
  await expect(page.getByText('Spicetify 2.46.7')).toBeVisible();
  const preview = page.locator('[data-testid="preview"]');
  const accent = () => preview.evaluate((el) => (el as HTMLElement).style.getPropertyValue('--spice-button'));
  const colour = (hex: string) => page.locator('input[type=color]').first().fill(hex);
  const nav = page.getByRole('navigation', { name: 'Design menus' });

  await colour('#8b5cf6');
  const purple = await accent();
  await nav.getByRole('button', { name: 'My designs' }).click();
  await page.getByRole('textbox', { name: 'Name' }).fill('Purple');
  await page.getByRole('button', { name: 'Save design' }).click();
  await expect(page.getByText('Saved as "Purple".')).toBeVisible();
  await colour('#f97316');
  expect(await accent()).not.toBe(purple);

  const card = page.getByRole('listitem', { name: 'Purple' });
  await card.getByRole('button', { name: 'Show "Purple" in the preview' }).click();
  expect(await accent()).toBe(purple);
  await expect(card.getByRole('button', { name: 'Save changes' })).toBeVisible();

  await colour('#22c55e');
  const green = await accent();
  await card.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.getByText('Saved your changes to "Purple".')).toBeVisible();
  await colour('#f97316');
  await card.getByRole('button', { name: 'Show "Purple" in the preview' }).click();
  expect(await accent()).toBe(green);
  await card.scrollIntoViewIfNeeded();
  await page.waitForTimeout(400);
  await page.screenshot({ path: 'test-results/designs-shown.png' });
});
