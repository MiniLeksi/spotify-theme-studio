// Test helper (I-014, reworked by I-015): the studio is one page, so a test "opens a screen" the way the owner does: it clicks the
// menu's name in the left column so that menu drops open. Menus stay open until clicked again.
import { fireEvent, screen, within } from '@testing-library/react';
import { HOME_TEXT, STUDIO_TEXT } from './messages';

/** The column of menus (the studio must be showing, not Settings). */
export const menuColumn = () => within(screen.getByRole('navigation', { name: STUDIO_TEXT.menusLabel }));

/** The header button of one menu (for example "Photo"). */
export const homeTile = (name: string | RegExp) => menuColumn().getByRole('button', { name });

/**
 * Goes back to the studio (unless already there) and drops the menu called `name` open, unless it already is.
 *
 * @example
 * openScreen('Part editor');
 */
export function openScreen(name: string | RegExp): void {
  const home = screen.getByRole('button', { name: HOME_TEXT.nav });
  if (home.getAttribute('aria-current') !== 'page') fireEvent.click(home);
  const header = homeTile(name);
  if (header.getAttribute('aria-expanded') !== 'true') fireEvent.click(header);
}
