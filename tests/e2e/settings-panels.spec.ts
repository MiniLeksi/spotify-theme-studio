// The Settings page: every setting is its own panel, its choices listed one under the other (owner, 2026-12-12).
import { expect, test, type Page } from '@playwright/test';

const PANELS = ['App theme', 'Text size', 'Zoom', 'Button in Spotify', 'App font', 'Welcome and sounds'];

async function open(page: Page, width: number, extra: Record<string, unknown> = {}) {
  await page.setViewportSize({ width, height: 900 });
  await page.addInitScript((settings) => {
    window.localStorage.setItem('theme-studio.settings', JSON.stringify({ welcome: false, ...settings }));
  }, extra);
  await page.goto('/?start=settings');
  await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible();
}

/** The panel with this title (the title bar has its own "Zoom" group, so look inside the Settings page only). */
const panelOf = (page: Page, name: string) =>
  page.locator('.settings .setting-panel').filter({ has: page.locator('.setting-title', { hasText: name }) });

const box = async (page: Page, name: string) => {
  const b = await panelOf(page, name).boundingBox();
  if (!b) throw new Error(`no panel ${name}`);
  return b;
};

test('each setting is its own card, side by side on a wide window, none overlapping', async ({ page }) => {
  await open(page, 1500);
  const boxes = await Promise.all(PANELS.map((name) => box(page, name)));
  for (const b of boxes) expect(b.width).toBeGreaterThan(150);
  for (let i = 0; i < boxes.length; i += 1) {
    for (let j = i + 1; j < boxes.length; j += 1) {
      const a = boxes[i];
      const b = boxes[j];
      if (!a || !b) continue;
      const apart =
        a.x + a.width <= b.x + 1 || b.x + b.width <= a.x + 1 || a.y + a.height <= b.y + 1 || b.y + b.height <= a.y + 1;
      expect(apart, `${PANELS[i] ?? ''} overlaps ${PANELS[j] ?? ''}`).toBe(true);
    }
  }
  // It really looks like a card: a visible background and rounded corners.
  const style = await panelOf(page, 'Zoom').evaluate((el) => {
    const s = getComputedStyle(el);
    return { radius: parseFloat(s.borderTopLeftRadius), background: s.backgroundColor };
  });
  expect(style.radius).toBeGreaterThanOrEqual(12);
  expect(style.background).not.toBe('rgba(0, 0, 0, 0)');
});

test("a panel's choices stand one under the other, left-aligned, inside the card", async ({ page }) => {
  await open(page, 1500);
  for (const name of ['Text size', 'App font', 'Welcome and sounds']) {
    const panel = panelOf(page, name);
    const card = await box(page, name);
    const items = panel.locator('.setting-options > *');
    const count = await items.count();
    expect(count, name).toBeGreaterThanOrEqual(2);
    let previous: { x: number; y: number; width: number; height: number } | null = null;
    for (let i = 0; i < count; i += 1) {
      const b = await items.nth(i).boundingBox();
      if (!b) throw new Error(`${name} item ${String(i)} has no box`);
      expect(b.x, `${name} item ${String(i)} stays inside the card`).toBeGreaterThanOrEqual(card.x);
      expect(b.x + b.width, `${name} item ${String(i)} stays inside the card`).toBeLessThanOrEqual(
        card.x + card.width + 1,
      );
      if (previous) {
        expect(b.y, `${name} item ${String(i)} is below the one before`).toBeGreaterThanOrEqual(
          previous.y + previous.height - 1,
        );
        expect(Math.abs(b.x - previous.x), `${name} items share a left edge`).toBeLessThan(2);
      }
      previous = b;
    }
  }
});

for (const width of [320, 600, 1000, 1500]) {
  test(`settings fit a ${String(width)} px window with the biggest text and a gothic theme: nothing spills sideways`, async ({
    page,
  }) => {
    await open(page, width, { textSize: 'large', theme: 'blood-moon', font: 'serif' });
    const spill = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(spill).toBeLessThanOrEqual(0);
    for (const name of PANELS) {
      const b = await box(page, name);
      expect(b.x).toBeGreaterThanOrEqual(0);
      expect(b.x + b.width).toBeLessThanOrEqual(width + 1);
    }
    // Nothing sticks out of its own card.
    const sticking = await page.evaluate(() =>
      [...document.querySelectorAll('.settings .setting-panel')].flatMap((card) => {
        const c = card.getBoundingClientRect();
        return [...card.querySelectorAll('*')]
          .filter((el) => el.getBoundingClientRect().width > 0 && el.getBoundingClientRect().right > c.right + 1)
          .map((el) => el.tagName);
      }),
    );
    expect(sticking).toEqual([]);
  });
}
