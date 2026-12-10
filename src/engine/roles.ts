// The colour roles a theme fills. Key names are Spicetify's color.ini keys (docs/reference/colour-roles.md);
// the order here is the order they are written to color.ini.

/** Every colour role, in color.ini order. */
export const ROLES = [
  'text',
  'subtext',
  'main',
  'main-elevated',
  'highlight',
  'highlight-elevated',
  'sidebar',
  'player',
  'card',
  'shadow',
  'selected-row',
  'button',
  'button-active',
  'button-disabled',
  'tab-active',
  'notification',
  'notification-error',
  'misc',
] as const;

/** One colour role, e.g. `'subtext'`. */
export type Role = (typeof ROLES)[number];

/** A full set of colours: every role present, each a lowercase `#rrggbb` (palette-rules invariant 5). */
export type Colours = Record<Role, string>;

/**
 * How each role is named to the owner (plain words, CLAUDE.md §2), used in readability notes.
 *
 * @example
 * `${ROLE_LABELS.subtext} made lighter` // 'Secondary text made lighter'
 */
export const ROLE_LABELS: Record<Role, string> = {
  text: 'Main text',
  subtext: 'Secondary text',
  main: 'The background',
  'main-elevated': 'Menus and the search box',
  highlight: 'The hover highlight',
  'highlight-elevated': 'The menu hover highlight',
  sidebar: 'The window frame',
  player: 'The player bar',
  card: 'Cards',
  shadow: 'Shadows',
  'selected-row': 'The selected row',
  button: 'The accent colour (play button, toggles)',
  'button-active': 'The pressed accent colour',
  'button-disabled': 'Switched-off toggles',
  'tab-active': 'The active tab',
  notification: 'Info messages',
  'notification-error': 'Error messages',
  misc: 'Decorative lines',
};
