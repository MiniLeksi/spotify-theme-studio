import { describe, expect, it } from 'vitest';
import { contrastRatio } from '../engine/contrast';
import {
  APP_FONTS,
  APP_THEMES,
  DEFAULT_SETTINGS,
  loadSettings,
  saveSettings,
  settingsVariables,
  TEXT_SIZES,
  type AppSettings,
  type SettingsStorage,
} from './appSettings';

function memory(initial?: string): SettingsStorage & { value: string | null } {
  const store = {
    value: initial ?? null,
    getItem: () => store.value,
    setItem: (_k: string, v: string) => (store.value = v),
  };
  return store;
}

describe('app themes', () => {
  it('offers at least four, the default first, and at least two gothic ones', () => {
    expect(APP_THEMES.length).toBeGreaterThanOrEqual(4);
    expect(APP_THEMES[0].id).toBe(DEFAULT_SETTINGS.theme);
    expect(APP_THEMES.filter((t) => t.gothic).length).toBeGreaterThanOrEqual(2);
    expect(new Set(APP_THEMES.map((t) => t.id)).size).toBe(APP_THEMES.length);
  });

  for (const theme of APP_THEMES) {
    describe(theme.name, () => {
      const c = theme.colours;
      for (const ground of [c.desk900, c.desk800, c.desk700, c.deskWell]) {
        it(`body text is readable on ${ground}`, () => {
          expect(contrastRatio(c.text, ground)).toBeGreaterThanOrEqual(7);
        });
        it(`muted text is readable on ${ground}`, () => {
          expect(contrastRatio(c.muted, ground)).toBeGreaterThanOrEqual(4.5);
        });
      }
    });
  }
});

describe('settings variables', () => {
  it('turns a choice into the CSS variables the window uses', () => {
    const vars = settingsVariables({ ...DEFAULT_SETTINGS, theme: 'crypt', textSize: 'large', font: 'serif' });
    expect(vars['--desk-800']).toBe(APP_THEMES.find((t) => t.id === 'crypt')?.colours.desk800);
    expect(vars['--text-scale']).toBe(String(TEXT_SIZES.large));
    expect(vars['--text']).toBe(APP_FONTS.find((f) => f.id === 'serif')?.stack);
  });

  it('the default theme writes exactly the colours the style sheet already has', () => {
    const vars = settingsVariables(DEFAULT_SETTINGS);
    expect(vars['--desk-900']).toBe('#181a1d');
    expect(vars['--desk-text']).toBe('#d9dbe0');
  });
});

describe('remembering settings', () => {
  const chosen: AppSettings = { theme: 'blood-moon', textSize: 'small', font: 'serif', welcome: false, sounds: false };

  it('saves and loads the same choice', () => {
    const storage = memory();
    saveSettings(storage, chosen);
    expect(loadSettings(storage)).toEqual(chosen);
  });

  it('nothing saved → the defaults', () => {
    expect(loadSettings(memory())).toEqual(DEFAULT_SETTINGS);
  });

  it('regression: a damaged or unknown value falls back to the default for that field only', () => {
    expect(loadSettings(memory('{not json'))).toEqual(DEFAULT_SETTINGS);
    expect(loadSettings(memory(JSON.stringify({ theme: 'nope', textSize: 'large', font: 7 })))).toEqual({
      ...DEFAULT_SETTINGS,
      textSize: 'large',
    });
  });

  it('the welcome switch is remembered, and anything but true/false means on', () => {
    expect(loadSettings(memory(JSON.stringify({ welcome: false }))).welcome).toBe(false);
    expect(loadSettings(memory(JSON.stringify({ welcome: 'no' }))).welcome).toBe(true);
  });

  it('a storage that refuses to save does not break the app', () => {
    const broken: SettingsStorage = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('full');
      },
    };
    expect(() => {
      saveSettings(broken, chosen);
    }).not.toThrow();
    expect(loadSettings(broken)).toEqual(DEFAULT_SETTINGS);
  });
});
