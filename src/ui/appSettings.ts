// The app's own look (I-008 U-02): which app theme, how big the text, which font. These change Morphfy JS Atelier's window,
// never the owner's Spotify design. Remembered in the window's own storage (`localStorage`), so no PC access is needed.

import { gradientCss } from '../engine/gradient';
import { OWNER_NAME } from './messages';
import { clampPanelWidth, DEFAULT_PANEL_WIDTH, panelGrow } from './zoom';

/** The colours one app theme sets. Names follow the CSS variables in app.css (`--desk-900` …). */
export interface AppThemeColours {
  desk900: string;
  desk850: string;
  desk800: string;
  desk700: string;
  deskLine: string;
  deskWell: string;
  text: string;
  muted: string;
  /** The glow colour of the little LED and the welcome text. */
  glow: string;
}

export interface AppTheme {
  id: string;
  name: string;
  /** One line shown under the name in Settings. */
  blurb: string;
  gothic: boolean;
  colours: AppThemeColours;
  /** A fade behind the window, 2–4 colours from top left to bottom right. Absent keeps the plain look. */
  gradient?: readonly string[];
}

/** How much of a card covers the fade behind it (the rest shows through). */
export const CARD_COVER = 0.72;

/** The first theme is the default, "Mixing desk": its values are exactly the ones in app.css. */
export const APP_THEMES: readonly [AppTheme, ...AppTheme[]] = [
  {
    id: 'mixing-desk',
    name: 'Mixing desk',
    blurb: 'Graphite studio hardware. The original.',
    gothic: false,
    colours: {
      desk900: '#181a1d',
      desk850: '#1b1d20',
      desk800: '#202226',
      desk700: '#2c2f34',
      deskLine: '#33363c',
      deskWell: '#0f1012',
      text: '#d9dbe0',
      muted: '#9a9da6',
      glow: '#3ddc84',
    },
  },
  {
    id: 'crypt',
    name: 'Crypt',
    blurb: 'Black stone and a blood-red glow.',
    gothic: true,
    colours: {
      desk900: '#0c0809',
      desk850: '#120c0d',
      desk800: '#181012',
      desk700: '#2a1a1d',
      deskLine: '#3d2226',
      deskWell: '#070405',
      text: '#ecdcd9',
      muted: '#b59b98',
      glow: '#e0243a',
    },
  },
  {
    id: 'midnight-chapel',
    name: 'Midnight chapel',
    blurb: 'Deep indigo windows, silver and violet light.',
    gothic: true,
    colours: {
      desk900: '#0b0a16',
      desk850: '#100e1d',
      desk800: '#161429',
      desk700: '#25213f',
      deskLine: '#37315a',
      deskWell: '#07060f',
      text: '#e3e0f2',
      muted: '#a9a4c8',
      glow: '#a78bfa',
    },
  },
  {
    id: 'blood-moon',
    name: 'Blood moon',
    blurb: 'Dark wine velvet with a pale moon glow.',
    gothic: true,
    colours: {
      desk900: '#16070d',
      desk850: '#1c0a11',
      desk800: '#230d16',
      desk700: '#3a1623',
      deskLine: '#552031',
      deskWell: '#0e0409',
      text: '#f1dfe3',
      muted: '#c4a0aa',
      glow: '#ff6b81',
    },
  },
  {
    id: 'graveyard-fog',
    name: 'Graveyard fog',
    blurb: 'Cold grey-green mist and old moss.',
    gothic: true,
    colours: {
      desk900: '#0d1211',
      desk850: '#121a18',
      desk800: '#172220',
      desk700: '#243431',
      deskLine: '#32463f',
      deskWell: '#080c0b',
      text: '#dbe8e3',
      muted: '#9db5ac',
      glow: '#7be0b2',
    },
  },
  {
    id: 'tokyo-night',
    name: 'Tokyo Night',
    blurb: 'Deep violet fading into neon pink.',
    gothic: false,
    colours: {
      desk900: '#0d0a2a',
      desk850: '#110d33',
      desk800: '#17123f',
      desk700: '#2a1e5c',
      deskLine: '#45307a',
      deskWell: '#0b0822',
      text: '#f5e9ff',
      muted: '#cdb4e6',
      glow: '#ff7ee3',
    },
    gradient: ['#130f40', '#3d1d6b', '#681664'],
  },
  {
    id: 'circuito',
    name: 'Circuito',
    blurb: 'Ocean blue fading into teal.',
    gothic: false,
    colours: {
      desk900: '#03131f',
      desk850: '#041a2a',
      desk800: '#052236',
      desk700: '#0a3a50',
      deskLine: '#135668',
      deskWell: '#020d16',
      text: '#e4fff8',
      muted: '#a3d8d2',
      glow: '#22d3c5',
    },
    gradient: ['#042a4a', '#074a58', '#084d52'],
  },
  {
    id: 'sunset',
    name: 'Sunset',
    blurb: 'Night plum fading into dusk rose.',
    gothic: false,
    colours: {
      desk900: '#14122a',
      desk850: '#1d1a39',
      desk800: '#2a1a42',
      desk700: '#451952',
      deskLine: '#662549',
      deskWell: '#0f0d20',
      text: '#fbeae6',
      muted: '#e0bcb9',
      glow: '#f39f5a',
    },
    gradient: ['#1d1a39', '#451952', '#662549'],
  },
  {
    id: 'blue-hour',
    name: 'Blue Hour',
    blurb: 'Navy sky turning rose.',
    gothic: false,
    colours: {
      desk900: '#0a1522',
      desk850: '#0f1d2f',
      desk800: '#15283c',
      desk700: '#26425a',
      deskLine: '#3b5c7a',
      deskWell: '#07101b',
      text: '#f0e6ee',
      muted: '#bccbe0',
      glow: '#c38eb4',
    },
    gradient: ['#0f1d2f', '#243e55', '#47354e'],
  },
  {
    id: 'deep-navy',
    name: 'Deep Navy',
    blurb: 'Deep navy with a pearl aqua light.',
    gothic: false,
    colours: {
      desk900: '#0a0b36',
      desk850: '#0c0d45',
      desk800: '#141760',
      desk700: '#28327a',
      deskLine: '#3e5ba3',
      deskWell: '#07082a',
      text: '#eef3ff',
      muted: '#c3d3f2',
      glow: '#75cbd1',
    },
    gradient: ['#0c0d45', '#243a80', '#1e455a'],
  },
  {
    id: 'jellyfish',
    name: 'Jellyfish',
    blurb: 'Dark water with a cerise glow.',
    gothic: false,
    colours: {
      desk900: '#0c001c',
      desk850: '#13002a',
      desk800: '#1d0436',
      desk700: '#3a1e67',
      deskLine: '#55308a',
      deskWell: '#080013',
      text: '#fbe9f4',
      muted: '#d6b4dc',
      glow: '#e65a98',
    },
    gradient: ['#13002a', '#3a1e67', '#741052'],
  },
];

/** Text sizes as a factor of the normal size. */
export const TEXT_SIZES = { small: 0.9, medium: 1, large: 1.2 } as const;
export type TextSizeId = keyof typeof TEXT_SIZES;

export interface AppFont {
  id: string;
  name: string;
  /** A CSS font stack that only names fonts the window already has (Figtree is bundled, the rest ship with Windows). */
  stack: string;
}

export const APP_FONTS: readonly [AppFont, ...AppFont[]] = [
  { id: 'figtree', name: 'Figtree (modern)', stack: "'Figtree Variable', 'Segoe UI', sans-serif" },
  { id: 'segoe', name: 'Segoe UI (Windows)', stack: "'Segoe UI', Tahoma, sans-serif" },
  { id: 'serif', name: 'Palatino (storybook)', stack: "'Palatino Linotype', 'Book Antiqua', Palatino, Georgia, serif" },
  { id: 'typewriter', name: 'Consolas (typewriter)', stack: "Consolas, 'Cascadia Mono', 'Courier New', monospace" },
];

export interface AppSettings {
  theme: string;
  textSize: TextSizeId;
  font: string;
  /** Show the welcome when the app opens. */
  welcome: boolean;
  /** What the welcome calls the owner; empty means just "Welcome". */
  callMe: string;
  /** The duck quack and the surprise sounds. */
  sounds: boolean;
  /** Window zoom, 1 = 100 % (buttons, text and spacing all scale). */
  zoom: number;
  /** Width of the left panel in px; it gets real room and its text grows a little. */
  panelWidth: number;
}

/** The longest name the welcome takes, so it always fits the window. */
export const CALL_ME_MAX = 24;

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'mixing-desk',
  textSize: 'medium',
  font: 'figtree',
  welcome: true,
  callMe: OWNER_NAME,
  sounds: true,
  zoom: 1,
  panelWidth: DEFAULT_PANEL_WIDTH,
};

/** The CSS variables a choice sets on the window's root element. */
export function settingsVariables(settings: AppSettings): Record<string, string> {
  const theme = APP_THEMES.find((t) => t.id === settings.theme) ?? APP_THEMES[0];
  const c = theme.colours;
  const font = APP_FONTS.find((f) => f.id === settings.font) ?? APP_FONTS[0];
  return {
    '--desk-900': c.desk900,
    '--desk-850': c.desk850,
    '--desk-800': c.desk800,
    '--desk-700': c.desk700,
    '--desk-line': c.deskLine,
    '--desk-well': c.deskWell,
    '--desk-text': c.text,
    '--desk-muted': c.muted,
    '--glow': c.glow,
    // Always set, so switching back from a theme with a fade removes it.
    '--desk-gradient': theme.gradient
      ? gradientCss(theme.gradient, 160)
      : 'linear-gradient(160deg, var(--desk-700), var(--desk-850) 55%, var(--desk-900))',
    '--card': theme.gradient
      ? `color-mix(in srgb, var(--desk-well) ${String(CARD_COVER * 100)}%, transparent)`
      : 'var(--desk-well)',
    '--text-scale': String(TEXT_SIZES[settings.textSize]),
    '--app-text-scale': String(TEXT_SIZES[settings.textSize]),
    '--panel-width': `${String(clampPanelWidth(settings.panelWidth))}px`,
    '--panel-grow': String(panelGrow(clampPanelWidth(settings.panelWidth))),
    '--text': font.stack,
  };
}

/** The part of `localStorage` we use (so tests can hand in a plain object). */
export interface SettingsStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

const KEY = 'theme-studio.settings';

/**
 * The remembered settings. Anything missing, damaged or unknown falls back to the default for that field.
 *
 * @example
 * loadSettings(localStorage); // { theme: 'crypt', textSize: 'large', font: 'figtree' }
 */
export function loadSettings(storage: SettingsStorage): AppSettings {
  let raw: unknown;
  try {
    raw = JSON.parse(storage.getItem(KEY) ?? 'null');
  } catch {
    return DEFAULT_SETTINGS;
  }
  const saved = typeof raw === 'object' && raw !== null ? (raw as Record<string, unknown>) : {};
  const theme = APP_THEMES.find((t) => t.id === saved.theme)?.id ?? DEFAULT_SETTINGS.theme;
  const font = APP_FONTS.find((f) => f.id === saved.font)?.id ?? DEFAULT_SETTINGS.font;
  const size =
    typeof saved.textSize === 'string' && saved.textSize in TEXT_SIZES
      ? (saved.textSize as TextSizeId)
      : DEFAULT_SETTINGS.textSize;
  const welcome = typeof saved.welcome === 'boolean' ? saved.welcome : DEFAULT_SETTINGS.welcome;
  const callMe = typeof saved.callMe === 'string' ? saved.callMe.slice(0, CALL_ME_MAX) : DEFAULT_SETTINGS.callMe;
  const sounds = typeof saved.sounds === 'boolean' ? saved.sounds : DEFAULT_SETTINGS.sounds;
  const zoom =
    typeof saved.zoom === 'number' && Number.isFinite(saved.zoom)
      ? Math.min(3, Math.max(0.5, saved.zoom))
      : DEFAULT_SETTINGS.zoom;
  const panelWidth =
    typeof saved.panelWidth === 'number' ? clampPanelWidth(saved.panelWidth) : DEFAULT_SETTINGS.panelWidth;
  return { theme, textSize: size, font, welcome, callMe, sounds, zoom, panelWidth };
}

/** Remembers the settings. A storage that refuses is ignored: the choice then lasts until the window closes. */
export function saveSettings(storage: SettingsStorage, settings: AppSettings): void {
  try {
    storage.setItem(KEY, JSON.stringify(settings));
  } catch {
    /* Settings are a nicety; never let a full or blocked storage break the app. */
  }
}
