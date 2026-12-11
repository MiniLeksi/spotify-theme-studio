// A PC with a lot on it (I-012 U-03): 250 saved designs (some with the longest names), 400 Windows fonts (some very long), 150 starred
// fonts and 150 starred colours. In a real browser at real widths: nothing spills sideways, long names stay inside their cards, the
// long lists scroll to the very end, and the app stays quick to react. The look is saved as screenshots in test-results/many/.
import { expect, test, type Page } from '@playwright/test';
import { manyFavourites } from '../../src/adapters/manyRecords.testkit';

const WIDTHS = [360, 800, 1300];

async function busyPage(page: Page, width: number, start: string): Promise<void> {
  await page.setViewportSize({ width, height: 800 });
  const favourites = JSON.stringify(manyFavourites());
  await page.addInitScript((f) => {
    window.localStorage.setItem('theme-studio.settings', JSON.stringify({ welcome: false }));
    window.localStorage.setItem('theme-studio.favourites', f);
  }, favourites);
  await page.goto(`/?pc=many-records&start=${start}`);
  await expect(page.getByText('Spicetify 2.46.7')).toBeVisible();
}

/** Anything wider than its panel, and the page's own sideways scroll. */
async function spill(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const found: string[] = [];
    const page = document.documentElement;
    if (page.scrollWidth - page.clientWidth > 1)
      found.push(`the page scrolls sideways (${String(page.scrollWidth)} > ${String(page.clientWidth)})`);
    for (const panel of document.querySelectorAll<HTMLElement>('.panel, .inspector, .designs, .font-picker')) {
      if (panel.getClientRects().length === 0) continue;
      if (panel.scrollWidth - panel.clientWidth > 1) found.push(`${panel.className} scrolls sideways`);
      const box = panel.getBoundingClientRect();
      for (const el of panel.querySelectorAll<HTMLElement>('li, button, strong, span, label')) {
        const r = el.getBoundingClientRect();
        if (r.width > 0 && r.right > box.right + 1)
          found.push(
            `<${el.tagName.toLowerCase()}> "${el.textContent.slice(0, 30)}" pokes out by ${String(Math.round(r.right - box.right))}px`,
          );
      }
    }
    return [...new Set(found)].slice(0, 6);
  });
}

for (const width of WIDTHS) {
  test(`${String(width)} px: 250 designs fit, scroll to the last one and stay inside their cards`, async ({ page }) => {
    await busyPage(page, width, 'designs');
    await expect(page.getByRole('listitem', { name: 'W'.repeat(39) + '0' })).toBeVisible(); // the longest-name design
    expect(await spill(page)).toEqual([]);
    const cards = page.locator('.design-card');
    expect(await cards.count()).toBe(251); // 250 designs and the damaged file
    // The list reaches its end: scroll the last card into view and it is really on screen.
    await cards.last().scrollIntoViewIfNeeded();
    await expect(cards.last()).toBeInViewport();
    await page.screenshot({ path: `test-results/many/designs-${String(width)}.png` });
  });

  test(`${String(width)} px: 400 fonts and 150 stars fit, with the very long names`, async ({ page }) => {
    await busyPage(page, width, 'parts');
    await page.getByRole('radio', { name: 'Song titles' }).check({ force: true });
    await page.getByRole('radio', { name: 'This PC' }).check({ force: true });
    const list = page.getByRole('list', { name: 'This PC' });
    await expect(list.getByRole('listitem')).toHaveCount(400);
    expect(await spill(page)).toEqual([]);
    await list.getByRole('listitem').last().scrollIntoViewIfNeeded();
    await page.screenshot({ path: `test-results/many/fonts-${String(width)}.png` });
    await page.getByRole('checkbox', { name: 'Favourites only' }).check();
    await expect(list.getByRole('listitem')).toHaveCount(150);
    expect(await spill(page)).toEqual([]);
  });
}

test('the colour screen with 150 starred colours keeps every star inside the panel', async ({ page }) => {
  await busyPage(page, 420, 'colour');
  expect(await spill(page)).toEqual([]);
  await page.screenshot({ path: 'test-results/many/colours-420.png' });
});

test('with 250 designs, saving a new one and switching still answer without a stall', async ({ page }) => {
  await busyPage(page, 1300, 'designs');
  const start = Date.now();
  await page.getByRole('textbox').first().fill('One more');
  await page.getByRole('button', { name: /^Save/ }).first().click();
  await expect(page.getByRole('listitem', { name: 'One more' })).toBeVisible({ timeout: 2500 });
  expect(Date.now() - start).toBeLessThan(2500);
});
