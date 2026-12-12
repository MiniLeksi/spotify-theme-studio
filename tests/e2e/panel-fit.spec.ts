// No sideways scrolling inside the left panels, on any screen (owner, 2026-12-11, P22): at every panel width and zoom, every
// control must sit inside its panel, and no panel may have a horizontal scroll bar. Checks both the scroll bars and the
// things a hidden overflow would silently cut off.
import { expect, test, type Page } from '@playwright/test';
import { png } from './png';

const VIEWS = [
  'colour',
  'photo',
  'parts',
  'icons',
  'menus',
  'buttons',
  'gradient',
  'designs',
  'settings',
  'templates',
  'home',
] as const;

async function problems(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const found: string[] = [];
    for (const panel of document.querySelectorAll<HTMLElement>(
      '.panel, .inspector, .icons-screen, .settings, .designs, .templates, .home',
    )) {
      if (panel.getClientRects().length === 0) continue;
      const box = panel.getBoundingClientRect();
      const name = panel.className.split(' ')[0] ?? 'panel';
      if (panel.scrollWidth - panel.clientWidth > 1) {
        found.push(`${name} scrolls sideways (${String(panel.scrollWidth)} > ${String(panel.clientWidth)})`);
      }
      for (const el of panel.querySelectorAll<HTMLElement>('*')) {
        if (el.getClientRects().length === 0) continue;
        const style = getComputedStyle(el);
        if (style.position === 'absolute' || style.position === 'fixed' || style.visibility === 'hidden') continue;
        // Text inside a native scroll container (a code box) may scroll by itself; everything else must fit.
        const r = el.getBoundingClientRect();
        if (r.width > 0 && r.right > box.right + 1 && !el.closest('code, pre, .command')) {
          found.push(
            `${name} > <${el.tagName.toLowerCase()} class="${el.className}"> pokes out by ${String(Math.round(r.right - box.right))}px`,
          );
        }
      }
    }
    return [...new Set(found)].slice(0, 6);
  });
}

for (const view of VIEWS) {
  test(`${view}: nothing scrolls sideways or pokes out of its panel, at any panel width and zoom`, async ({ page }) => {
    await page.setViewportSize({ width: 1300, height: 900 });
    for (const panelWidth of [200, 260, 420, 720]) {
      for (const zoom of [1, 1.5]) {
        await page.addInitScript(
          ([w, z]) => {
            window.localStorage.setItem(
              'theme-studio.settings',
              JSON.stringify({ panelWidth: w, zoom: z, welcome: false, font: 'typewriter', textSize: 'large' }),
            );
          },
          [panelWidth, zoom],
        );
        await page.goto(`/?start=${view}`);
        await expect(page.getByText('Spicetify 2.46.7')).toBeVisible();
        if (view === 'photo') {
          await page.getByLabel('Choose a picture').setInputFiles({
            name: 'a.png',
            mimeType: 'image/png',
            buffer: png(96, 64, [200, 40, 40], [30, 60, 160]),
          });
          await page.getByRole('checkbox', { name: /Show my picture/ }).check();
        }
        if (view === 'parts') await page.locator('.inspector').waitFor();
        expect(await problems(page), `${view} at panel ${String(panelWidth)}, zoom ${String(zoom)}`).toEqual([]);
        await page.evaluate(() => {
          window.localStorage.clear();
        });
      }
    }
  });
}

test('regression: the Photo sliders are long enough to slide with the mouse at the normal panel width, text size and zoom', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1300, height: 900 });
  for (const font of ['figtree', 'typewriter']) {
    await page.addInitScript((f) => {
      window.localStorage.setItem(
        'theme-studio.settings',
        JSON.stringify({ welcome: false, font: f, textSize: 'large' }),
      );
    }, font);
    await page.goto('/?start=photo');
    await page.getByLabel('Choose a picture').setInputFiles({
      name: 'a.png',
      mimeType: 'image/png',
      buffer: png(96, 64, [200, 40, 40], [30, 60, 160]),
    });
    await page.getByRole('checkbox', { name: /Show my picture/ }).check();
    for (const name of [/Blur/, /Darken/, /grain/i]) {
      const box = await page.getByRole('slider', { name }).boundingBox();
      expect(box?.width ?? 0, `${font} ${String(name)}`).toBeGreaterThanOrEqual(140);
    }
    await page.evaluate(() => {
      window.localStorage.clear();
    });
  }
});
