// Browser-test helper (I-014): the top bar holds only Home and Settings now, so a journey reaches any other screen the way the owner
// does, through Home's tiles.
import type { Page } from '@playwright/test';

/**
 * Goes to Home (unless already there) and opens the screen whose tile is called `name`.
 *
 * @example
 * await openScreen(page, 'Part editor');
 */
export async function openScreen(page: Page, name: string): Promise<void> {
  const home = page.getByRole('button', { name: 'Home', exact: true });
  if ((await home.getAttribute('aria-current')) !== 'page') await home.click();
  await page
    .getByRole('region', { name: 'What shall we make today?' })
    .getByRole('button', { name, exact: true })
    .click();
}
