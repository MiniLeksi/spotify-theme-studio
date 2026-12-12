import { describe, expect, it } from 'vitest';
import { contrastRatio } from '../engine/contrast';
import { gradientSamples } from '../engine/gradient';
import { mixColours } from '../engine/wallpaper';
import {
  APP_FONTS,
  APP_THEMES,
  CARD_COVER,
  CALL_ME_MAX,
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

describe('app themes with a gradient (from the owner’s palettes, 2026-12-12)', () => {
  const faded = APP_THEMES.filter((t) => t.gradient);

  it('are the six palettes', () => {
    expect(faded.map((t) => t.name)).toEqual([
      'Tokyo Night',
      'Circuito',
      'Sunset',
      'Blue Hour',
      'Deep Navy',
      'Jellyfish',
    ]);
  });

  for (const theme of faded) {
    it(`${theme.name}: text stays readable over every part of its fade, on the window and on the see-through cards`, () => {
      const c = theme.colours;
      for (const stop of gradientSamples(theme.gradient ?? [])) {
        // The window's soft corner glow adds up to 9 % of the text colour; a card covers the fade at CARD_COVER.
        for (const ground of [mixColours(stop, c.text, 0.09), mixColours(stop, c.deskWell, CARD_COVER)]) {
          expect(contrastRatio(c.text, ground), `text on ${ground}`).toBeGreaterThanOrEqual(7);
          expect(contrastRatio(c.muted, ground), `muted on ${ground}`).toBeGreaterThanOrEqual(4.5);
        }
      }
    });
  }

  it('paints the fade behind the window and lets the cards show it; other themes stay as they were', () => {
    const tokyo = settingsVariables({ ...DEFAULT_SETTINGS, theme: 'tokyo-night' });
    expect(tokyo['--desk-gradient']).toContain('linear-gradient(160deg, #130f40');
    expect(tokyo['--card']).toBe(`color-mix(in srgb, var(--desk-well) ${String(CARD_COVER * 100)}%, transparent)`);
    const plain = settingsVariables(DEFAULT_SETTINGS);
    expect(plain['--desk-gradient']).toBe(
      'linear-gradient(160deg, var(--desk-700), var(--desk-850) 55%, var(--desk-900))',
    );
    expect(plain['--card']).toBe('var(--desk-well)');
  });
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

describe('zoom and panel width settings', () => {
  it('start at 100 % and the normal panel width', () => {
    expect(DEFAULT_SETTINGS.zoom).toBe(1);
    expect(DEFAULT_SETTINGS.panelWidth).toBe(260);
  });
  it('are remembered', () => {
    const storage = memory();
    saveSettings(storage, { ...DEFAULT_SETTINGS, zoom: 1.5, panelWidth: 400 });
    expect(loadSettings(storage)).toMatchObject({ zoom: 1.5, panelWidth: 400 });
  });
  it('regression: odd saved values are put back in range, or to the default when they are not numbers', () => {
    const load = (o: object) => loadSettings(memory(JSON.stringify(o)));
    expect(load({ zoom: 99 }).zoom).toBe(3);
    expect(load({ zoom: 0.01 }).zoom).toBe(0.5);
    expect(load({ zoom: 'big' }).zoom).toBe(1);
    expect(load({ panelWidth: 5000 }).panelWidth).toBe(720);
    expect(load({ panelWidth: 12 }).panelWidth).toBe(200);
    expect(load({ panelWidth: null }).panelWidth).toBe(260);
  });
  it('set the panel width, how much its text grows, and the app text scale as CSS variables', () => {
    const wide = settingsVariables({ ...DEFAULT_SETTINGS, panelWidth: 390, textSize: 'large' });
    expect(wide['--panel-width']).toBe('390px');
    expect(Number(wide['--panel-grow'])).toBeCloseTo(1.125, 5);
    expect(wide['--app-text-scale']).toBe(String(TEXT_SIZES.large));
    expect(settingsVariables(DEFAULT_SETTINGS)['--panel-grow']).toBe('1');
  });
});

describe('remembering settings', () => {
  const chosen: AppSettings = {
    theme: 'blood-moon',
    textSize: 'small',
    font: 'serif',
    welcome: false,
    callMe: 'DJ Duck',
    sounds: false,
    zoom: 1.25,
    panelWidth: 340,
  };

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

  it('remembers what to call the owner, keeps it short, and starts with their first name', () => {
    const load = (callMe: unknown) => loadSettings(memory(JSON.stringify({ callMe }))).callMe;
    expect(DEFAULT_SETTINGS.callMe).toBe('Johnny');
    expect(load('DJ Duck')).toBe('DJ Duck');
    expect(load('')).toBe('');
    expect(load(7)).toBe('Johnny');
    expect(load('x'.repeat(80))).toHaveLength(CALL_ME_MAX);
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
