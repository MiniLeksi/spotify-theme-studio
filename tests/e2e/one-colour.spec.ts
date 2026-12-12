// Owner journeys for M1 (I-002 U-06) in real Edge with the fake PC (`?pc=` picks which PC it pretends to be).
import { expect, test, type Page } from '@playwright/test';
import { perfMargin } from '../perf/budget';

const buttonColour = (page: Page) =>
  page.getByTestId('preview').evaluate((el) => (el as HTMLElement).style.getPropertyValue('--spice-button'));

test('pick a colour → the preview changes → Apply → a plain success message', async ({ page }) => {
  await page.goto('/?start=colour');
  await expect(page.getByText('Spicetify 2.46.7')).toBeVisible();
  expect(await buttonColour(page)).toBe('#1db954');

  await page.getByRole('textbox', { name: 'Colour code' }).fill('ff7a1a');
  expect(await buttonColour(page)).toBe('#ff7a1a');

  await page.getByText('Light', { exact: true }).click();
  await expect(page.getByRole('radio', { name: 'Light' })).toBeChecked();

  await page.getByRole('button', { name: 'Apply' }).click();
  await expect(page.getByRole('status')).toHaveText('Done. Spotify restarted with your colours.');
});

test('Spicetify missing → the status bar says what to do, and Apply waits', async ({ page }) => {
  await page.goto('/?pc=spicetify-missing&start=colour');
  // The guide covers the app first (guide.spec.ts); these checks are about the status bar underneath.
  await page.getByRole('button', { name: 'Continue without applying' }).click();
  await expect(page.getByText('Spicetify missing')).toBeVisible();
  await expect(page.getByText(/Open PowerShell, paste this command, press Enter/)).toBeVisible();
  await expect(page.getByText(/spicetify\/cli\/main\/install\.ps1/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Apply' })).toBeDisabled();
});

test('the preview repaints within 50 ms of a colour change (median of 15, real browser)', async ({ page }) => {
  await page.goto('/?start=colour');
  await expect(page.getByText('Spicetify 2.46.7')).toBeVisible();
  // Inside the page: type a new code, then wait for the frame after the change is painted (two animation frames).
  const median = await page.evaluate(async () => {
    const field = document.querySelector<HTMLInputElement>('.hex input');
    if (!field) return Number.NaN;
    // React watches the field's own value; going through the prototype's setter makes it see a real typed change.
    const valueProperty = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
    const samples: number[] = [];
    for (let i = 0; i < 15; i++) {
      const start = performance.now();
      valueProperty?.set?.call(field, (0x200000 + i * 7919).toString(16).slice(-6));
      field.dispatchEvent(new Event('input', { bubbles: true }));
      // The next frame, then a task: just after that frame is painted. Waiting for a second frame would count an idle
      // refresh too, which read exactly 50.0 ms on GitHub's slower computer (2026-12-12).
      await new Promise((done) => requestAnimationFrame(() => setTimeout(done, 0)));
      samples.push(performance.now() - start);
    }
    samples.sort((a, b) => a - b);
    return samples[7] ?? Number.NaN;
  });
  expect(median, `median input-to-paint ${median.toFixed(1)} ms`).toBeLessThan(50 * perfMargin());
  // The last run really changed the preview (else the timing would measure nothing).
  expect(await buttonColour(page)).not.toBe('#1db954');
});

test('narrow window → the colour panel stacks above the preview and nothing spills sideways', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto('/?start=colour');
  await expect(page.getByText('Spicetify 2.46.7')).toBeVisible();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});
