// Test helper (I-014): the top bar holds only Home and Settings now, so a test reaches any other screen the way the owner does,
// through Home's tiles.
import { fireEvent, screen, within } from '@testing-library/react';
import { HOME_TEXT } from './messages';

/** The tile for a screen on the Home page (Home must be showing). */
export const homeTile = (name: string | RegExp) =>
  within(screen.getByRole('region', { name: HOME_TEXT.title })).getByRole('button', { name });

/**
 * Goes to Home (unless already there) and opens the screen whose tile is called `name`.
 *
 * @example
 * openScreen('Part editor');
 */
export function openScreen(name: string | RegExp): void {
  const home = screen.getByRole('button', { name: HOME_TEXT.nav });
  if (home.getAttribute('aria-current') !== 'page') fireEvent.click(home);
  fireEvent.click(homeTile(name));
}
