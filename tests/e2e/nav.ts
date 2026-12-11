// Browser-test helper (I-014, reworked by I-015): the studio is one page. A journey "opens a screen" the way the owner does: it clicks the
// menu's name in the left column so that menu drops open (menus stay open until clicked again).
import type { Page } from '@playwright/test';

/**
 * Goes back to the studio (unless already there) and drops the menu called `name` open, unless it already is.
 *
 * @example
 * await openScreen(page, 'Part editor');
 */
export async function openScreen(page: Page, name: string): Promise<void> {
  const home = page.getByRole('button', { name: 'Home', exact: true });
  if ((await home.getAttribute('aria-current')) !== 'page') await home.click();
  const header = page.getByRole('navigation', { name: 'Design menus' }).getByRole('button', { name, exact: true });
  if ((await header.getAttribute('aria-expanded')) !== 'true') await header.click();
}
