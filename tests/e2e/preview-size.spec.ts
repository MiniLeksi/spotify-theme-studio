// The Spotify preview uses the room it is given (owner, 2026-12-12): wide on a big window, never spilling on a small one.
import { expect, test, type Page } from '@playwright/test';

async function sizes(page: Page, width: number, start: string) {
  await page.setViewportSize({ width, height: 1000 });
  await page.addInitScript(() => {
    window.localStorage.setItem('theme-studio.settings', JSON.stringify({ welcome: false }));
  });
  await page.goto(`/?start=${start}`);
  const stage = page.locator('.stage-body');
  const preview = page.locator('.stage-body .spotify').first();
  await expect(preview).toBeVisible();
  const s = (await stage.boundingBox()) ?? { x: 0, y: 0, width: 0, height: 0 };
  const p = (await preview.boundingBox()) ?? { x: 0, y: 0, width: 0, height: 0 };
  const spill = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  return { stage: s, preview: p, spill };
}

for (const start of ['colour', 'parts']) {
  test(`regression: on a full-screen window the preview is wide, not stuck small (${start})`, async ({ page }) => {
    const { stage, preview, spill } = await sizes(page, 1986, start);
    expect(preview.width).toBeGreaterThan(1000); // was 754 px of a 1685 px card
    expect(preview.width).toBeGreaterThan(stage.width * 0.6);
    expect(preview.x).toBeGreaterThanOrEqual(stage.x);
    expect(preview.x + preview.width).toBeLessThanOrEqual(stage.x + stage.width + 1);
    expect(spill).toBeLessThanOrEqual(0);
  });

  for (const width of [1366, 1100, 900, 420]) {
    test(`on a ${String(width)} px window the preview fills its card and does not spill (${start})`, async ({
      page,
    }) => {
      const { stage, preview, spill } = await sizes(page, width, start);
      expect(preview.width).toBeGreaterThan(Math.min(stage.width, 300) * 0.9);
      expect(preview.x).toBeGreaterThanOrEqual(stage.x - 1);
      expect(preview.x + preview.width).toBeLessThanOrEqual(stage.x + stage.width + 1);
      expect(spill).toBeLessThanOrEqual(0);
    });
  }
}
