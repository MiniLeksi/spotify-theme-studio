import { expect, test, type Page } from '@playwright/test';
import { openScreen } from './nav';

/**
 * Responsive window (I-008 U-01): drag the window from phone-narrow to full-screen and nothing may spill
 * sideways or hide a button. The page is resized live (not reloaded) so the layout has to follow the window.
 */
const WIDTHS = [320, 480, 760, 1024, 1440] as const;

/** Buttons and inputs the owner can click that stick out of the window (left < 0 or right > width), skipping ones scrolled inside a clipping box. */
async function unreachable(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const width = document.documentElement.clientWidth;
    const bad: string[] = [];
    for (const el of document.querySelectorAll<HTMLElement>('button, input, select, a[href]')) {
      const box = el.getBoundingClientRect();
      if (box.width === 0 || box.height === 0) continue;
      // Inside a horizontally scrolling strip (the chips, the fonts list) is fine: the owner scrolls it.
      let scroller: HTMLElement | null = el.parentElement;
      let scrolls = false;
      while (scroller) {
        const overflowX = getComputedStyle(scroller).overflowX;
        if ((overflowX === 'auto' || overflowX === 'scroll') && scroller.scrollWidth > scroller.clientWidth)
          scrolls = true;
        scroller = scroller.parentElement;
      }
      if (scrolls) continue;
      if (box.left < -0.5 || box.right > width + 0.5) {
        bad.push(
          `${el.tagName.toLowerCase()} "${(el.getAttribute('aria-label') ?? el.textContent).trim().slice(0, 30)}" ${String(Math.round(box.left))}..${String(Math.round(box.right))} of ${String(width)}`,
        );
      }
    }
    return bad;
  });
}

async function sideways(page: Page): Promise<number> {
  return page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
}

test('colour screen: no sideways spill and every button reachable from 320 to 1440 px, resized live', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 800 });
  await page.goto('/?start=colour');
  await expect(page.getByText('Spicetify 2.46.7')).toBeVisible();
  for (const width of [...WIDTHS].reverse().concat([...WIDTHS])) {
    await page.setViewportSize({ width, height: 800 });
    expect(await sideways(page), `sideways spill at ${String(width)}`).toBeLessThanOrEqual(0);
    expect(await unreachable(page), `unreachable controls at ${String(width)}`).toEqual([]);
  }
});

test('part editor: no sideways spill and every button reachable from 320 to 1440 px', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 800 });
  await page.goto('/?start=colour');
  await openScreen(page, 'Part editor');
  await page.getByRole('radio', { name: 'Song titles' }).check();
  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: 800 });
    expect(await sideways(page), `sideways spill at ${String(width)}`).toBeLessThanOrEqual(0);
    expect(await unreachable(page), `unreachable controls at ${String(width)}`).toEqual([]);
  }
});

test('the layout switches when the window is resized: two columns when wide, stacked when narrow', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 800 });
  await page.goto('/?start=colour');
  const columns = () =>
    page.locator('.bench').evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(' ').length);
  expect(await columns()).toBe(2);
  await page.setViewportSize({ width: 480, height: 800 });
  expect(await columns()).toBe(1);
  await page.setViewportSize({ width: 1440, height: 800 });
  expect(await columns()).toBe(2);
});

test('the window can be dragged down to a phone width (the app asks for no larger minimum)', async ({ page }) => {
  await page.goto('/?start=colour');
  const min = await page.evaluate(() =>
    parseInt(getComputedStyle(document.querySelector('.desk') as Element).minWidth, 10),
  );
  expect(min).toBeLessThanOrEqual(320);
});

test('settings screen with the largest text and a gothic theme: no spill and every button reachable at every width', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 800 });
  await page.goto('/?start=colour');
  await page.getByRole('button', { name: 'Settings' }).click();
  await page.getByRole('radio', { name: 'Large' }).check({ force: true });
  await page.getByRole('radio', { name: /Crypt/ }).check({ force: true });
  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: 800 });
    expect(await sideways(page), `sideways spill at ${String(width)}`).toBeLessThanOrEqual(0);
    expect(await unreachable(page), `unreachable controls at ${String(width)}`).toEqual([]);
  }
});

test('large text on the colour screen and the part editor also fits from 320 to 1440 px', async ({ page }) => {
  await page.goto('/?start=colour');
  await page.getByRole('button', { name: 'Settings' }).click();
  await page.getByRole('radio', { name: 'Large' }).check({ force: true });
  await page.getByRole('button', { name: 'Settings' }).click();
  for (const view of ['colour', 'parts'] as const) {
    if (view === 'parts') await openScreen(page, 'Part editor');
    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: 800 });
      expect(await sideways(page), `${view}: sideways spill at ${String(width)}`).toBeLessThanOrEqual(0);
      expect(await unreachable(page), `${view}: unreachable at ${String(width)}`).toEqual([]);
    }
  }
});

test('settings are remembered when the window is reopened', async ({ page }) => {
  await page.goto('/?start=colour');
  await page.getByRole('button', { name: 'Settings' }).click();
  await page.getByRole('radio', { name: /Midnight chapel/ }).check({ force: true });
  await page.reload();
  const desk = await page.evaluate(() => document.documentElement.style.getPropertyValue('--desk-800'));
  expect(desk).toBe('#161429');
});

test('regression: the Settings screen replaces the studio instead of drawing over it', async ({ page }) => {
  await page.goto('/?start=colour');
  await page.getByRole('button', { name: 'Settings' }).click();
  await expect(page.getByTestId('preview')).toBeHidden();
  await page.getByRole('button', { name: 'Settings' }).click(); // the gear again goes back to the studio
  await expect(page.getByRole('heading', { name: 'Live preview' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Your colour' })).toBeVisible(); // the menu that was open is still open
  await expect(page.getByTestId('preview')).toBeVisible();
});

test('the window draws its own title bar: three buttons, Maximize turns into Restore, and it fits at 320 px', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto('/?start=colour');
  const bar = page.locator('.titlebar');
  await expect(bar.getByRole('button', { name: 'Minimize' })).toBeVisible();
  await expect(bar.getByRole('button', { name: 'Close' })).toBeVisible();
  await bar.getByRole('button', { name: 'Maximize' }).click();
  await expect(bar.getByRole('button', { name: 'Restore' })).toBeVisible();
  expect(await sideways(page)).toBeLessThanOrEqual(0);
});

test('welcome: "Hi Johnny" with drips shows on open, lets clicks through, and a click skips it', async ({ page }) => {
  await page.goto('/?start=colour');
  const welcome = page.getByRole('region', { name: 'Welcome' });
  await expect(welcome).toContainText('Hi Johnny');
  await expect(welcome.locator('.drip').first()).toBeAttached();
  // Clicking a button underneath works at once (the overlay never blocks) and also skips the welcome.
  await page.getByRole('button', { name: 'Settings' }).click();
  await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible();
  await expect(welcome).toBeHidden();
});

test('welcome with reduced motion: nothing animates, the drips hang still', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/?start=colour');
  const drip = page.locator('.drip').first();
  expect(await drip.evaluate((el) => getComputedStyle(el).animationName)).toBe('none');
  expect(await drip.evaluate((el) => el.getBoundingClientRect().height)).toBeGreaterThan(5);
  expect(await page.locator('.welcome-text').evaluate((el) => getComputedStyle(el).animationName)).toBe('none');
});

test('welcome fits a 320 px window', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto('/?start=colour');
  await expect(page.getByRole('region', { name: 'Welcome' })).toBeVisible();
  expect(await sideways(page)).toBeLessThanOrEqual(0);
});
