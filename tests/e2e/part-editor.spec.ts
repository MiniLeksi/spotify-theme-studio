// Owner journey for M2 (I-006 U-03): click a part in the preview, change it, see it change, Apply.
import { expect, test } from '@playwright/test';

test('click a part → the inspector follows → change its size → the preview changes → Apply', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText('Spicetify 2.46.7')).toBeVisible();
  await page.getByRole('button', { name: 'Part editor' }).click();

  await page.getByTestId('preview').locator('[data-part="card-titles"]').first().click();
  await expect(page.getByRole('radio', { name: 'Card titles' })).toBeChecked();
  await expect(page.getByRole('group', { name: /Changes for Card titles/ })).toBeVisible();
  // Only what a text part allows: no corner roundness.
  await expect(page.getByText('Corner roundness')).toHaveCount(0);

  await page.getByRole('radio', { name: 'Song titles' }).check();
  const title = page.getByTestId('preview').locator('[data-part="song-titles"]').first();
  const before = await title.evaluate((el) => getComputedStyle(el).fontSize);
  await page.getByRole('slider', { name: /^Size/ }).fill('40');
  await expect(title).not.toHaveCSS('font-size', before);
  await expect(title).toHaveCSS('font-size', '32px');

  await page.getByRole('button', { name: 'Apply' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Done.' })).toBeVisible();
});

test('a part change repaints within 50 ms (median of 15, real browser)', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText('Spicetify 2.46.7')).toBeVisible();
  await page.getByRole('button', { name: 'Part editor' }).click();
  await page.getByRole('radio', { name: 'Song titles' }).check();
  const median = await page.evaluate(async () => {
    const slider = document.querySelector<HTMLInputElement>('.controls input[type=range]');
    if (!slider) return Number.NaN;
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
    const samples: number[] = [];
    for (let i = 0; i < 15; i++) {
      const start = performance.now();
      setter?.set?.call(slider, String(20 + i));
      slider.dispatchEvent(new Event('input', { bubbles: true }));
      await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
      samples.push(performance.now() - start);
    }
    samples.sort((a, b) => a - b);
    return samples[7] ?? Number.NaN;
  });
  expect(median, `median input-to-paint ${median.toFixed(1)} ms`).toBeLessThan(50);
});

test('narrow window → the part editor stays inside the window', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Part editor' }).click();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});

test('fonts: pick a built-in font, a Windows font and a searched Google font; the preview follows each', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page.getByText('Spicetify 2.46.7')).toBeVisible();
  await page.getByRole('button', { name: 'Part editor' }).click();
  await page.getByRole('radio', { name: 'Song titles' }).check();
  const title = page.getByTestId('preview').locator('[data-part="song-titles"]').first();

  await page.getByRole('button', { name: 'Fraunces' }).click();
  await expect(title).toHaveCSS('font-family', /Fraunces/);

  await page.getByText('On this PC', { exact: true }).click();
  await page.getByRole('button', { name: 'Georgia' }).click();
  await expect(title).toHaveCSS('font-family', /Georgia/);

  await page.getByText('Google Fonts', { exact: true }).click();
  await page.getByRole('searchbox', { name: 'Search Google Fonts' }).fill('lob');
  await page.getByRole('button', { name: 'Search', exact: true }).click();
  await page.getByRole('button', { name: 'Use Lobster' }).click();
  await expect(title).toHaveCSS('font-family', /Lobster/);

  await page.getByRole('button', { name: 'Apply' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Done.' })).toBeVisible();
});
