// Owner journey for M2 (I-006 U-03): click a part in the preview, change it, see it change, Apply.
import { expect, test } from '@playwright/test';
import { perfMargin } from '../perf/budget';
import { openScreen } from './nav';

test('click a part → the inspector follows → change its size → the preview changes → Apply', async ({ page }) => {
  await page.goto('/?start=colour');
  await expect(page.getByText('Spicetify 2.46.7')).toBeVisible();
  await openScreen(page, 'Part editor');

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
  await page.goto('/?start=colour');
  await expect(page.getByText('Spicetify 2.46.7')).toBeVisible();
  await openScreen(page, 'Part editor');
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
      // The next frame, then a task: just after that frame is painted. Waiting for a second frame would count an idle
      // refresh too, which read exactly 50.0 ms on GitHub's slower computer (2026-12-12).
      await new Promise((done) => requestAnimationFrame(() => setTimeout(done, 0)));
      samples.push(performance.now() - start);
    }
    samples.sort((a, b) => a - b);
    return samples[7] ?? Number.NaN;
  });
  expect(median, `median input-to-paint ${median.toFixed(1)} ms`).toBeLessThan(50 * perfMargin());
});

test('narrow window → the part editor stays inside the window', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto('/?start=colour');
  await openScreen(page, 'Part editor');
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});

test('fonts: pick a built-in font, a Windows font and a searched Google font; the preview follows each', async ({
  page,
}) => {
  await page.goto('/?start=colour');
  await expect(page.getByText('Spicetify 2.46.7')).toBeVisible();
  await openScreen(page, 'Part editor');
  await page.getByRole('radio', { name: 'Song titles' }).check();
  const title = page.getByTestId('preview').locator('[data-part="song-titles"]').first();

  await page.getByRole('button', { name: 'Fraunces', exact: true }).click();
  await expect(title).toHaveCSS('font-family', /Fraunces/);

  await page.getByText('This PC', { exact: true }).click();
  await page.getByRole('button', { name: 'Georgia', exact: true }).click();
  await expect(title).toHaveCSS('font-family', /Georgia/);

  await page.getByText('Google', { exact: true }).click();
  await page.getByRole('searchbox', { name: 'Search Google Fonts' }).fill('lob');
  await page.getByRole('button', { name: 'Search', exact: true }).click();
  await page.getByRole('button', { name: 'Use Lobster' }).click();
  await expect(title).toHaveCSS('font-family', /Lobster/);

  await page.getByRole('button', { name: 'Apply' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Done.' })).toBeVisible();
});

test('compare: three layouts, and Keep / Undo change what "kept" means', async ({ page }) => {
  await page.goto('/?start=colour');
  await expect(page.getByText('Spicetify 2.46.7')).toBeVisible();
  await openScreen(page, 'Part editor');
  await page.getByRole('radio', { name: 'Song titles' }).check();
  await page.getByRole('slider', { name: /^Size/ }).fill('40');

  // Close-up (default): three samples, only "Your change" differs from the original.
  const fontSize = (id: string) =>
    page
      .getByTestId(`sample-${id}`)
      .getByText('Night Drive')
      .evaluate((el) => getComputedStyle(el).fontSize);
  expect(await fontSize('Original Spotify')).toBe('20px');
  expect(await fontSize('Your change')).toBe('32px');

  await page.getByRole('button', { name: 'Keep change' }).click();
  expect(await fontSize('Kept version')).toBe('32px');
  await expect(page.getByRole('button', { name: 'Keep change' })).toBeDisabled();

  await page.getByText('Side by side', { exact: true }).click();
  await expect(page.getByTestId('preview-original')).toBeVisible();
  await expect(page.getByTestId('preview-current')).toBeVisible();
  await expect(page.getByTestId('preview')).toBeVisible();

  await page.getByText('Slider', { exact: true }).click();
  await expect(page.getByTestId('preview-before')).toBeAttached();
  await page.getByRole('slider', { name: 'Slide to compare' }).fill('80');
  const cut = await page.locator('.slider-layers').evaluate((el) => el.style.getPropertyValue('--cut'));
  expect(cut).toBe('80%');
});

test('force: the checkbox is there for every part and ticking it reaches Apply', async ({ page }) => {
  await page.goto('/?start=colour');
  await expect(page.getByText('Spicetify 2.46.7')).toBeVisible();
  await openScreen(page, 'Part editor');
  await page.getByRole('radio', { name: 'Everything (default for all text)' }).check();
  await page.getByRole('button', { name: 'Fraunces', exact: true }).click();
  const box = page.getByRole('checkbox', { name: /Force: override Spotify/ });
  await box.check();
  await expect(box).toBeChecked();
  await page.getByRole('button', { name: 'Apply' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Done.' })).toBeVisible();
});
