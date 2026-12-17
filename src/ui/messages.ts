// Every sentence the owner reads lives here, in plain language (CLAUDE.md §2), so wording can be
// reviewed in one place and tests can look for the exact text.

import type { AppErrorKind, Environment } from '../adapters';

/** The app's name, shown as the window title and the main heading. Must match `APP_TITLE` in src-tauri/src/lib.rs. */
export const APP_TITLE = 'Morphfy JS Atelier';

/** The command that installs Spicetify, shown with a copy button when it is missing (ADR-0007: the app never runs it). */
export const SPICETIFY_INSTALL_COMMAND =
  'iwr -useb https://raw.githubusercontent.com/spicetify/cli/main/install.ps1 | iex';

export const TEXT = {
  sources: { templates: 'Templates', colour: 'One colour', photo: 'Photo' },
  comingSoon: 'Coming soon',
  colourPanel: 'Your colour',
  hexLabel: 'Colour code',
  hexInvalid: 'Type six letters or digits, like 1db954.',
  modeLabel: 'Spotify background',
  dark: 'Dark',
  light: 'Light',
  previewLabel: 'Preview of Spotify with your colours',
  apply: 'Apply',
  applying: 'Applying… Spotify is restarting.',
  applied: 'Done. Spotify restarted with your colours.',
  checking: 'Checking Spotify and Spicetify…',
  checkFailed: 'Couldn’t check Spotify and Spicetify. Close Morphfy JS Atelier and open it again.',
  copyFailed: 'Couldn’t copy. Select the command and press Ctrl+C.',
  copy: 'Copy',
  copied: 'Copied',
} as const;

/** One status light in the footer: whether it is ready, and what the owner sees. */
export interface StatusLine {
  ready: boolean;
  label: string;
  /** What to do when it is not ready. */
  help?: string;
  /** Show the Spicetify install command (with a copy button) under the help. */
  showInstallCommand?: boolean;
}

/**
 * The two status lights for an environment.
 *
 * @example
 * statusLines({ spotify: 'desktop', spotifyVersion: '1.3.13', spicetifyVersion: null })[1].help;
 * // 'Spicetify is needed to apply designs. Open PowerShell, paste this command, press Enter, then reopen Morphfy JS Atelier.'
 */
export function statusLines(environment: Environment): [StatusLine, StatusLine] {
  const spotify: StatusLine =
    environment.spotify === 'desktop'
      ? { ready: true, label: `Spotify ${shortVersion(environment.spotifyVersion)}`.trim() }
      : environment.spotify === 'store'
        ? {
            ready: false,
            label: 'Spotify (Microsoft Store)',
            help: 'The Microsoft Store version of Spotify cannot be themed. Uninstall it and install Spotify from spotify.com.',
          }
        : {
            ready: false,
            label: 'Spotify not found',
            help: 'Install Spotify from spotify.com, then reopen Morphfy JS Atelier.',
          };
  const spicetify: StatusLine =
    environment.spicetifyVersion === null
      ? {
          ready: false,
          label: 'Spicetify missing',
          help: 'Spicetify is needed to apply designs. Open PowerShell, paste this command, press Enter, then reopen Morphfy JS Atelier.',
          showInstallCommand: true,
        }
      : { ready: true, label: `Spicetify ${environment.spicetifyVersion}` };
  return [spotify, spicetify];
}

/** `1.3.13.2972.g6a2b09af` → `1.3.13`: the build details mean nothing to the owner. */
function shortVersion(version: string | null): string {
  return version === null ? '' : version.split('.').slice(0, 3).join('.');
}

/** What went wrong, and what to do, for each kind of failure (docs/explanation/architecture.md, "Error model"). */
export const ERROR_MESSAGES: Record<AppErrorKind, { message: string; action: string }> = {
  'spicetify-missing': {
    message: 'Spicetify isn’t installed, so the design can’t be applied.',
    action: 'Install it with the command in the bar below, then try again.',
  },
  'spotify-store-version': {
    message: 'This is the Microsoft Store version of Spotify, which can’t be themed.',
    action: 'Install Spotify from spotify.com instead.',
  },
  'spotify-running-locked': {
    message: 'Spotify was busy with its files.',
    action: 'Close Spotify and press Apply again.',
  },
  'apply-failed': {
    message: 'Spicetify couldn’t apply the design.',
    action:
      'Press Apply again. If it still fails, close Spotify completely (right-click its icon by the clock, Quit) and press Apply once more.',
  },
  'file-io': {
    message: 'Morphfy JS Atelier couldn’t save its files.',
    action: 'Check the disk isn’t full, then press Apply again.',
  },
  offline: {
    message: 'Morphfy JS Atelier needs the internet for this, and couldn’t reach it.',
    action: 'Check your connection and try again. Your built-in and Windows fonts still work.',
  },
  refused: {
    message: 'Morphfy JS Atelier can’t use that one.',
    action: 'Pick another. Only free fonts that allow copying are accepted.',
  },
  'update-failed': {
    message: 'The new version couldn’t be installed.',
    action: 'Your current version still works. Try again in a little while.',
  },
  'installed-only': {
    message: 'This copy of Morphfy JS Atelier is for development and can’t add the button.',
    action: 'Open the installed Morphfy JS Atelier and add it there.',
  },
  unknown: {
    message: 'Something unexpected went wrong.',
    action: 'Press Apply again. If it keeps happening, tell Claude what you did.',
  },
};

/** The part editor's words (I-006). */
export const INSPECTOR_TEXT = {
  partEditor: 'Part editor',
  title: 'Parts',
  partList: 'Pick a part, or click it in the preview',
  controlsFor: 'Changes for',
  useDefault: 'Back to normal',
  resetPart: 'Reset this part',
  size: 'Size',
  weight: 'Boldness',
  colour: 'Colour',
  radius: 'Corner roundness',
  pill: 'Fully round',
  spacing: 'Inner spacing',
  border: 'Border',
  addBorder: 'Add a border',
  width: 'Thickness',
  lineStyle: 'Line style',
  solid: 'Solid',
  dashed: 'Dashed',
  dotted: 'Dotted',
  shadow: 'Shadow',
  addShadow: 'Add a shadow',
  blur: 'Softness',
  down: 'Distance down',
  strength: 'Strength',
  glow: 'Glow',
  addGlow: 'Add a glow',
  force: 'Force: override Spotify’s own styling',
  forceHint:
    'Beats any rule Spotify has for this part. Text and icons are changed everywhere inside it; for Everything, the whole window including pop-ups. Use it when a change does not show up.',
} as const;

/** The font picker's words (I-006 U-04). */
export const FONT_TEXT = {
  font: 'Font',
  where: 'Where the font comes from',
  tabs: { bundled: 'Built in', windows: 'This PC', google: 'Google' },
  using: 'Using',
  spotifyOwn: 'Spotify’s own font',
  loading: 'Looking at the fonts on this PC…',
  searchLabel: 'Search Google Fonts',
  searchPlaceholder: 'for example Lobster',
  search: 'Search',
  noResults: 'No free font with that name. Try fewer letters.',
  use: 'Use',
  downloading: 'Downloading the font…',
  licence: 'Downloaded. It is free to use (an open licence); the licence note is saved with the font.',
} as const;

/** The compare view's words (I-006 U-05). */
export const COMPARE_TEXT = {
  layoutLabel: 'How to compare',
  layouts: { closeup: 'Close-up', three: 'Side by side', slider: 'Slider' },
  againstLabel: 'Compare with',
  against: { original: 'Original Spotify', current: 'Kept version' },
  original: 'Original Spotify',
  current: 'Kept version',
  change: 'Your change',
  closeUp: 'Close-up of',
  previewOf: 'preview of Spotify',
  slide: 'Slide to compare',
  keep: 'Keep change',
  undo: 'Undo change',
  pending: 'You have a change that is not kept yet.',
} as const;

/** The Settings screen's words (I-008 U-02). */
export const SETTINGS_TEXT = {
  open: 'Settings',
  title: 'Settings',
  intro: "These change how Morphfy JS Atelier itself looks. Your Spotify design isn't touched.",
  theme: 'App theme',
  textSize: 'Text size',
  sizes: { small: 'Small', medium: 'Medium', large: 'Large' },
  font: 'App font',
  zoom: 'Zoom',
  zoomHint:
    'Makes everything in the window bigger or smaller, buttons and text too. Ctrl and + or −, or Ctrl 0 to go back to 100 %. You can also drag the edge of the left panel to make it wider.',
  zoomIn: 'Zoom in',
  zoomOut: 'Zoom out',
  zoomReset: 'Back to 100 %',
  panelReset: 'Left panel: normal width',
  extras: 'Welcome and sounds',
  welcome: 'Say hello when the app opens',
  callMe: 'What should the app call you?',
  sounds: 'Sounds (a duck quacks when you apply, plus a few surprises)',
  reset: 'Back to the original look',
  button: 'Button in Spotify',
  buttonHint:
    'A button at the top of Spotify that opens Morphfy JS Atelier. A tiny helper waits for it and starts with Windows. Spotify restarts when you add or remove it.',
  buttonAdd: 'Add the button',
  buttonRemove: 'Remove the button',
  buttonOn: 'The button is in Spotify.',
  buttonWorking: 'Working… Spotify is restarting.',
} as const;

/** The window's own title bar (I-008 U-03). */
export const TITLEBAR_TEXT = {
  minimize: 'Minimize',
  maximize: 'Maximize',
  restore: 'Restore',
  close: 'Close',
  zoomIn: 'Zoom in',
  zoomOut: 'Zoom out',
  zoomReset: 'Zoom back to 100 %',
  zoomGroup: 'Zoom',
} as const;

/** The drag edge of the left panel (I-010). */
export const RESIZE_TEXT = {
  label: 'Resize the left panel',
  hint: 'Drag, or use the left and right arrow keys. Double-click or press Home to go back to the normal width.',
} as const;

/** The owner's first name: what the welcome calls them until they type something else in Settings. */
export const OWNER_NAME = 'Johnny';

/**
 * The welcome (I-008 U-04): a big greeting and, smaller, the app's name under it.
 *
 * @example
 * WELCOME_TEXT.greeting('Johnny'); // 'Welcome Johnny'
 * WELCOME_TEXT.greeting(''); // 'Welcome'
 */
export const WELCOME_TEXT = {
  label: 'Welcome',
  greeting: (name: string) => (name.trim() === '' ? 'Welcome' : `Welcome ${name.trim()}`),
  to: `to ${APP_TITLE}`,
} as const;

/** The Icons screen (I-007 U-02). */
/** The Menus screen's words (I-013). */
export const MENUS_TEXT = {
  nav: 'Menus',
  title: 'Menus',
  intro: 'Make Spotify’s pop-up menus (the three dots and the right-click menu) see-through.',
  styleLabel: 'Menu style',
  styles: { normal: 'Normal', frosted: 'Frosted glass', tinted: 'Tinted' },
  hints: {
    normal: 'Spotify’s menus keep their solid colour.',
    frosted: 'See-through with a soft blur of what is behind.',
    tinted: 'See-through, washed with the design’s accent colour.',
  },
  clarity: 'See-through',
  blur: 'Blur',
  raised: 'A little less see-through than you asked, so the text stays easy to read.',
  labelsLabel: 'Hover labels',
  labelStyles: { normal: 'Normal', solid: 'Your colour', frosted: 'Frosted glass' },
  labelHints: {
    normal: 'The names that show when your mouse rests on a button look as Spotify draws them.',
    solid: 'Solid, in the colour you picked for the design.',
    frosted: 'See-through with a soft blur of what is behind.',
  },
  labelSample: 'Shuffle',
  labelSummary: { solid: 'labels in your colour', frosted: 'frosted labels' },
} as const;

export const GRADIENT_TEXT = {
  title: 'Gradient',
  intro: 'Let colours fade into each other behind Spotify. The panels turn see-through so you can see them.',
  switchLabel: 'Background gradient',
  off: 'Off',
  on: 'On',
  colour: (n: number) => `Colour ${String(n)}`,
  add: 'Add a colour',
  remove: 'Remove a colour',
  angle: 'Direction',
  dim: 'Soften',
  softened: 'Softened a little more than you asked, so the text stays easy to read.',
  photoShowing:
    'Your photo is on the background right now, so the gradient is hidden. Switch the photo background off to see it.',
  summary: (colours: number) => `${String(colours)} colours`,
} as const;

/** The bottom line that says which version of this app is running. */
export const appVersionLine = (version: string) => `Morphfy JS Atelier ${version}`;

export const ICONS_TEXT = {
  nav: 'Icons',
  title: 'Icons',
  intro: 'Pick a whole set, or open a group and change one icon at a time.',
  changed: (count: number) => `${String(count)} changed`,
  packs: 'Icon pack',
  original: 'Original Spotify',
  mixed: 'Your own mix of icons.',
  use: 'Use',
  switchOn: (name: string) => `Use a new ${name} icon`,
  unavailable: 'Spotify gives no way to change this one',
  choosePicture: (name: string) => `Choose a picture for ${name}`,
  picturePanel: (name: string) => `New picture for ${name}`,
  close: 'Done',
  upload: 'Upload a photo or a picture (JPG, PNG, WebP or SVG)',
  pickFile: 'Choose a picture…',
  chosenFile: (name: string) => `Chosen: ${name}`,
  stencil: 'Colour it like my theme',
  stencilHelp: 'Tick this for a one-colour shape. Untick it to keep the picture’s own colours.',
  searchLabel: 'Search free icons online',
  search: 'Search',
  searching: 'Searching…',
  noHits: 'No free icon with that name. Try another word.',
  chooseHit: (id: string) => `Use ${id}`,
  licenceNote: 'Every icon listed is free to use without credit.',
  badKind: 'Only JPG, PNG, WebP and SVG pictures work as icons.',
  tooBig: 'That picture is too big. Pick one under 1 MB.',
  photoTooBig: 'That picture is too big. Pick one under 30 MB.',
  badPicture: 'That picture can’t be opened. Try another one.',
  shortcutOnly: 'For your shortcut only: desktop Spotify shows no logo',
  savedPhoto: 'Done. Your picture keeps its own colours. Press Apply to see it in Spotify.',
  savedLogo: 'Done. Now press “Make a Spotify shortcut with this icon” below to put it on your shortcut.',
  svgRefused: 'That SVG can’t be used because',
  saved: 'Done. The icon is in your design; press Apply to see it in Spotify.',
  shortcutHeading: 'Spotify shortcut',
  shortcutHelp:
    'Makes a second Spotify shortcut, on the Desktop and in the Start menu, wearing your Spotify logo icon. Your own Spotify shortcuts are left alone.',
  shortcutWindowNote:
    'Windows draws the icon of Spotify’s open window itself, so that one may still show Spotify’s own icon.',
  shortcutMake: 'Make a Spotify shortcut with this icon',
  shortcutReset: 'Remove my shortcut',
  shortcutDone: 'Done. Look for “Spotify (Morphfy JS Atelier)” on your Desktop and in the Start menu.',
  shortcutGone: 'Done. My shortcut is gone; your own Spotify shortcuts are as they were.',
  shortcutNoPicture: 'That picture can’t be drawn as an icon. Pick another logo picture.',
} as const;

/** The environment guide (I-005 U-04): shown when Spotify or Spicetify isn't ready. */
export const GUIDE_TEXT = {
  title: 'Let’s get Spotify ready',
  intro:
    'Morphfy JS Atelier needs the desktop version of Spotify and a small helper called Spicetify. Here is what to do.',
  storeHeading: 'Switch to the desktop version of Spotify',
  storeSteps: [
    'Close Spotify completely (right-click its icon near the clock, then Quit).',
    'Open Start, then Settings, then Apps, find Spotify and press Uninstall.',
    'Go to spotify.com/download and press the Download button (not the Microsoft Store link), then run the installer.',
    'Log in. Your playlists come back by themselves; downloaded songs need downloading again.',
  ],
  missingHeading: 'Install Spotify',
  missingSteps: ['Go to spotify.com/download and press the Download button.', 'Run the installer and log in.'],
  spicetifyHeading: 'Install Spicetify',
  spicetifySteps: [
    'Open the Start menu, type PowerShell and press Enter.',
    'Copy the line below, paste it into the blue window (right-click pastes) and press Enter.',
    'When it stops, close that window and come back here.',
  ],
  copy: 'Copy',
  copied: 'Copied',
  copyFailed: 'Couldn’t copy. Select the line and press Ctrl+C.',
  checkAgain: 'Check again',
  continue: 'Continue without applying',
} as const;

/** The "Spotify updated" banner (I-005 U-01). */
export const UPDATED_TEXT = {
  title: 'Spotify updated itself, so your design is gone.',
  why: 'Spotify updates wipe Spicetify’s changes. Putting your design back takes one click.',
  reapply: 'Re-apply my design',
  noDesign: 'Pick a design and press Apply to put it back.',
  dismiss: 'Hide this',
} as const;

/** The words for updating Morphfy JS Atelier itself (I-011, ADR-0020). */
export const APP_UPDATE_TEXT = {
  title: 'A new version of Morphfy JS Atelier is ready.',
  now: 'Update now',
  later: 'Later',
  installing: 'Updating… Morphfy JS Atelier will close and open again in a moment.',
} as const;

/** The house icon, and the "Last applied" card at the top of My designs (I-009, moved there by I-015). */
export const HOME_TEXT = {
  nav: 'Home',
  last: 'Last applied',
  lastNone: 'Nothing applied yet. Your last design will show up here.',
  applyAgain: 'Apply again',
  look: 'Look at the last applied design in the big preview',
  savedCount: (n: number) => (n === 1 ? '1 saved design' : `${String(n)} saved designs`),
} as const;

/** The Buttons menu (I-016): Solid or Glass per group of Spotify's buttons. */
type ButtonGroupName = 'top-bar' | 'library' | 'player';
const BUTTON_GROUP_WORDS: Record<ButtonGroupName, string> = {
  'top-bar': 'home and search',
  library: 'library',
  player: 'player',
};

export const BUTTONS_TEXT = {
  nav: 'Buttons',
  title: 'Buttons',
  intro: 'Make some of Spotify’s buttons glass or tinted, or keep them solid.',
  groups: {
    'top-bar': 'Home and search',
    library: 'Create and library filters',
    player: 'Play, skip, shuffle and repeat',
  },
  styles: { solid: 'Solid', glass: 'Glass', tinted: 'Tinted' },
  clarity: 'See-through',
  blur: 'Blur',
  raised: 'Made a little less see-through so the words stay easy to read.',
  /** The words of the buttons the look-alike draws. */
  preview: { create: 'Create', filters: ['Playlists', 'Podcasts', 'Albums'] },
  summary: (glass: readonly ButtonGroupName[], tinted: readonly ButtonGroupName[] = []) => {
    const list = (groups: readonly ButtonGroupName[]) => groups.map((g) => BUTTON_GROUP_WORDS[g]).join(', ');
    return [
      ...(glass.length > 0 ? [`Glass: ${list(glass)}`] : []),
      ...(tinted.length > 0 ? [`Tinted: ${list(tinted)}`] : []),
    ].join(' · ');
  },
} as const;

/** The one-page studio (I-015): the menus on the left, the Spotify preview in the middle. */
export const STUDIO_TEXT = {
  menusLabel: 'Design menus',
  groups: { start: 'Start a design', tune: 'Fine-tune', keep: 'Yours' },
  sections: {
    colour: { title: 'One colour', blurb: 'Pick one colour and see all of Spotify change.' },
    photo: { title: 'Photo', blurb: 'Colours and a wallpaper taken from your picture.' },
    templates: { title: 'Templates', blurb: 'Ready-made looks to start from, or mix one into your own.' },
    parts: { title: 'Part editor', blurb: 'Restyle fonts, sizes and colours of single parts.' },
    icons: { title: 'Icons', blurb: 'Swap Spotify’s icons for a whole set, or one at a time.' },
    menus: { title: 'Menus', blurb: 'Make pop-up menus frosted or tinted glass.' },
    buttons: { title: 'Buttons', blurb: 'Glass or solid: home, search, library and player buttons.' },
    gradient: { title: 'Gradient', blurb: 'Colours that fade into each other behind Spotify.' },
    designs: { title: 'My designs', blurb: 'Your saved designs: switch with one click.' },
  },
  soon: 'Coming soon',
  previewHeading: 'Live preview',
  previewHint: 'Every change from every menu shows here at once. Spotify itself changes when you press Apply.',
  compare: 'Compare',
  /** The short line beside a menu's name, so a folded menu still tells what is set in it. */
  summary: {
    colour: (hex: string) => hex.toUpperCase(),
    fromPhoto: 'From your photo',
    fromTemplate: (name: string) => name,
    noPhoto: 'No picture yet',
    photo: 'Picture chosen',
    changed: (n: number) => `${String(n)} changed`,
    custom: (n: number) => `${String(n)} swapped`,
  },
} as const;

/** The My designs screen's words (I-009 U-02). */
export const DESIGNS_TEXT = {
  nav: 'My designs',
  title: 'My designs',
  saveHeading: 'Save what I am making',
  nameLabel: 'Name',
  namePlaceholder: 'for example Midnight mix',
  save: 'Save design',
  saved: (name: string) => `Saved as "${name}".`,
  nameProblems: {
    empty: 'Give it a name first.',
    'too-long': 'That name is too long (40 characters at most).',
    taken: 'You already have a design with that name. Pick another, or rename the old one.',
  },
  saveFailed: 'The design could not be saved. Nothing was changed.',
  loadFailed: 'Your saved designs could not be read.',
  empty: 'Nothing saved yet. Make something you like, then save it here.',
  apply: 'Apply',
  show: (name: string) => `Show "${name}" in the preview`,
  peeking: (name: string) => `Looking at "${name}". Move away to go back to yours.`,
  showing: 'In the preview now. Change anything in the menus on the left, then save it here.',
  saveChanges: 'Save changes',
  savedChanges: (name: string) => `Saved your changes to "${name}".`,
  pictureFailed: (name: string) => `The picture of "${name}" could not be opened.`,
  edit: 'Edit',
  rename: 'Rename',
  renameSave: 'Save name',
  cancel: 'Cancel',
  delete: 'Delete',
  deleteAsk: (name: string) => `Delete "${name}" for good?`,
  deleteYes: 'Yes, delete',
  deleteNo: 'Keep it',
  damaged: 'Damaged: this file cannot be used.',
  damagedWhy: 'What is wrong',
  forName: (name: string) => `Actions for ${name}`,
  restoreHeading: 'Go back to the original Spotify',
  restoreHelp: 'Takes all of Morphfy JS Atelier’s changes out of Spotify. Your saved designs stay here.',
  restore: 'Restore original Spotify',
  restoreAsk: 'This puts Spotify back to normal and restarts it, so your music stops for a moment. Go ahead?',
  restoreYes: 'Yes, restore',
  restoreNo: 'Not now',
  restoring: 'Restoring… Spotify is restarting.',
  restored: 'Done. Spotify is back to normal.',
} as const;

/** The Templates gallery and mixing (I-003 U-02, U-04). */
export const TEMPLATES_TEXT = {
  nav: 'Templates',
  title: 'Templates',
  intro:
    'Ready-made looks to start from. Using one replaces what you are making now, so save it in My designs first if you want to keep it.',
  useWhole: 'Use this template',
  layersLabel: 'Or take just a part of it',
  colours: 'Just its colours',
  fontsAndShapes: 'Just its fonts and shapes',
  icons: 'Just its icons',
  noIcons: 'This template has no icons of its own yet.',
  light: 'Light',
  dark: 'Dark',
  forName: (name: string) => `Template ${name}`,
  basedOn: (name: string) =>
    `Based on the template "${name}". Changing the colour here starts from your own colour instead.`,
} as const;

export const MIX_TEXT = {
  heading: 'Mix with a template',
  copyLabel: "Copy this part's style from a template",
  none: 'Choose a template…',
  theirs: (name: string) => `${name}'s version`,
  yours: 'Yours now',
  withChange: 'After copying',
  copy: 'Copy it',
  cancel: 'Never mind',
  switchOff: "Use Spotify's own style for this part",
  switchOffHint: 'Switches this part off in your design: Spotify draws it its own way.',
} as const;

/** Favourites (I-009 U-03): stars on fonts and colours, and the "Favourites only" filter. */
export const FAV_TEXT = {
  only: 'Favourites only',
  starFont: (family: string) => `Add ${family} to favourites`,
  unstarFont: (family: string) => `Remove ${family} from favourites`,
  emptyFonts: 'No favourite fonts yet. Press the star next to a font to add it here.',
  coloursHeading: 'Your colours',
  coloursHint: 'The colour you are using, colours you applied lately, and your favourites.',
  starColour: (hex: string) => `Add ${hex} to favourites`,
  unstarColour: (hex: string) => `Remove ${hex} from favourites`,
  chooseColour: (hex: string) => `Use ${hex}`,
  emptyColours: 'No favourite colours yet. Press the star next to a colour to add it here.',
} as const;

/** The Photo screen (I-004 U-03, U-04). */
export const PHOTO_TEXT = {
  title: 'Photo',
  intro: 'Choose a picture you love. Spotify takes its colours, and can show the picture itself behind everything.',
  drop: 'Drop a picture here, or press to choose one',
  dropHint: 'JPG, PNG or WebP, up to 30 MB',
  inputLabel: 'Choose a picture',
  reading: 'Reading the picture…',
  problems: {
    type: 'That file is not a picture Morphfy JS Atelier can use. Choose a JPG, PNG or WebP.',
    size: 'That picture is bigger than 30 MB. Choose a smaller one.',
    unreadable: 'Morphfy JS Atelier could not read that picture. Try another one.',
  },
  swatchesLabel: 'Colours in your picture',
  swatchesHint: 'Press a colour to use it as the main (accent) colour.',
  swatch: (hex: string) => `Use ${hex} as the accent`,
  modeLabel: 'Spotify background',
  wallpaperLabel: 'Wallpaper',
  wallpaperOn: 'Show my picture behind Spotify',
  blur: 'Blur',
  darken: 'Darken',
  darkenRaised: (percent: number) => `Darkened to ${String(percent)} % so the text stays readable`,
  filterLabel: 'Look',
  filters: {
    original: 'Original',
    'black-and-white': 'Black and white',
    duotone: 'Duotone',
    vivid: 'Vivid',
    faded: 'Faded',
  },
  grain: 'Film grain',
  none: 'Pick a picture first.',
  tooBig: 'This design is too big for Spotify to load. Try a smaller or simpler picture.',
  previewLabel: 'Your picture',
  basedOn: 'Based on your photo. Picking a colour here starts from your own colour instead.',
} as const;
