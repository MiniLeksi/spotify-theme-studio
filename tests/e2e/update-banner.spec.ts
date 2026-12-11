// "Spotify updated" banner (I-005 U-01) in real Edge: the fake PC `?pc=spotify-updated` has a newer Spotify than the one
// the last design was applied on.
import { expect, test } from '@playwright/test';

test('Spotify updated → a banner offers one-click re-apply, then goes away', async ({ page }) => {
  await page.goto('/?pc=spotify-updated&start=colour');
  await expect(page.getByText('Spicetify 2.46.7')).toBeVisible();
  await expect(page.getByText('Spotify updated itself, so your design is gone.')).toBeVisible();
  // No design was remembered in this fresh browser, so there is nothing to re-apply yet: the banner says what to do.
  await expect(page.getByText(/Pick a design and press Apply/)).toBeVisible();
  await page.getByRole('button', { name: 'Apply' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Done.' })).toBeVisible();
  // The apply was made on the new Spotify, so the banner has done its job.
  await expect(page.getByText('Spotify updated itself, so your design is gone.')).toHaveCount(0);
});

test('a healthy PC shows no banner', async ({ page }) => {
  await page.goto('/?start=colour');
  await expect(page.getByText('Spicetify 2.46.7')).toBeVisible();
  await expect(page.getByText('Spotify updated itself')).toHaveCount(0);
});

// ---- The banners and the window layout (owner, 2026-12-12) ----
import { APP_THEMES } from '../../src/ui/appSettings';
import { contrastRatio } from '../../src/engine/contrast';

/** The colour a CSS colour value really paints, as #rrggbb (any syntax the browser understands, e.g. color-mix). */
async function painted(page: import('@playwright/test').Page, css: string): Promise<string> {
  return page.evaluate((value) => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1;
    const ctx = canvas.getContext('2d', { willReadFrequently: true }) as CanvasRenderingContext2D;
    ctx.fillStyle = value;
    ctx.fillRect(0, 0, 1, 1);
    const [r = 0, g = 0, b = 0] = ctx.getImageData(0, 0, 1, 1).data;
    return `#${[r, g, b].map((n) => n.toString(16).padStart(2, '0')).join('')}`;
  }, css);
}

for (const theme of APP_THEMES) {
  test(`regression: the banner's buttons are readable in the ${theme.name} theme`, async ({ page }) => {
    await page.addInitScript((id) => {
      window.localStorage.setItem('theme-studio.settings', JSON.stringify({ theme: id, welcome: false }));
    }, theme.id);
    await page.goto('/?pc=update-ready&start=colour');
    for (const name of ['Update now', 'Later']) {
      const button = page.getByRole('button', { name, exact: true });
      await expect(button).toBeVisible();
      const style = await button.evaluate((el) => {
        const s = getComputedStyle(el);
        return { color: s.color, background: s.backgroundColor };
      });
      const ratio = contrastRatio(await painted(page, style.color), await painted(page, style.background));
      expect(ratio, `${name} in ${theme.name}`).toBeGreaterThanOrEqual(4.5);
    }
    // The banner itself keeps its words readable too.
    const banner = page.locator('.update-banner').first();
    const bannerStyle = await banner.evaluate((el) => {
      const s = getComputedStyle(el);
      return { color: s.color, background: s.backgroundColor };
    });
    expect(
      contrastRatio(await painted(page, bannerStyle.color), await painted(page, bannerStyle.background)),
    ).toBeGreaterThanOrEqual(4.5);
  });
}

test('regression: with the update bar showing, the window lays out exactly as without it', async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 800 });
  await page.addInitScript(() => {
    window.localStorage.setItem('theme-studio.settings', JSON.stringify({ welcome: false }));
  });
  await page.goto('/?pc=update-ready&start=colour');
  const banner = page.locator('.update-banner').first();
  await expect(banner).toBeVisible();
  const box = async (selector: string) =>
    (await page.locator(selector).first().boundingBox()) ?? { x: 0, y: 0, width: 0, height: 0 };
  const top = await box('header.strip-top');
  const bench = await box('main.bench');
  const foot = await box('footer.strip-bottom');
  const bar = await box('.update-banner');
  // Top bar keeps its slim size, the workbench takes all the height that is left, the footer sits at the very bottom.
  expect(top.height).toBeLessThan(80);
  expect(bench.height).toBeGreaterThan(400);
  expect(Math.abs(bench.y - (top.y + top.height))).toBeLessThan(2);
  expect(Math.abs(foot.y + foot.height - 800)).toBeLessThan(2);
  expect(Math.abs(foot.y - (bench.y + bench.height))).toBeLessThan(2);
  // The same window without the bar: the workbench is exactly the banner's height taller.
  await page.getByRole('button', { name: 'Later', exact: true }).click();
  await expect(banner).toHaveCount(0);
  const after = await box('main.bench');
  expect(Math.abs(after.height - (bench.height + bar.height))).toBeLessThan(2);
  expect((await box('header.strip-top')).height).toBeCloseTo(top.height, 0);
});
