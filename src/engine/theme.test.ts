import { describe, expect, it } from 'vitest';
import { schemeFromSeed } from './scheme';
import { migrateTheme, parseTheme, serialiseTheme, type Theme } from './theme';

/** A valid minimal theme (empty parts, fonts, icons; no wallpaper). */
function minimal(): Theme {
  return {
    schemaVersion: 1,
    id: 'spotify-green-1a2b',
    name: 'Spotify green',
    source: { kind: 'colour', seed: '#1db954', fill: 'deep' },
    mode: 'dark',
    colours: schemeFromSeed('#1db954', 'dark').colours,
    parts: {},
    fonts: [],
    icons: {},
    adjustments: [],
    createdAt: '2026-12-10T12:00:00Z',
    updatedAt: '2026-12-10T12:00:00Z',
  };
}

/** A theme using every section, filled. */
function full(): Theme {
  return {
    ...minimal(),
    id: 'dusk-photo-9f00',
    name: 'Dusk photo',
    source: { kind: 'photo', image: 'images/3f9a.jpg', accentIndex: 2 },
    wallpaper: { enabled: true, image: 'images/3f9a.jpg', blur: 16, dim: 0.55, filter: 'duotone', grain: 0.35 },
    fonts: [
      { id: 'inter', family: 'Inter', source: 'bundled', file: 'assets/fonts/inter.woff2', weights: [400, 700] },
      { id: 'segoe-ui', family: 'Segoe UI', source: 'windows', weights: [400] },
    ],
    parts: {
      everything: { font: 'segoe-ui' },
      'song-titles': {
        font: 'inter',
        size: 15,
        weight: 700,
        colour: '#ffeecc',
        radius: 6,
        spacing: 4,
        border: { width: 1, colour: '#334455', style: 'dashed' },
        shadow: { x: 0, y: 2, blur: 8, colour: '#000000', opacity: 0.4 },
        glow: { blur: 12, colour: '#ff00aa', opacity: 0.6 },
        from: 'neon-nights',
      },
      lyrics: { off: true },
    },
    icons: {
      play: { asset: 'pack:rounded/play', mode: 'mask' },
      logo: { asset: 'assets/icons/my-logo.png', mode: 'picture' },
    },
    adjustments: ['Secondary text made lighter so it reads clearly on the background.'],
  };
}

const errorsOf = (raw: unknown): string[] => {
  const result = parseTheme(raw);
  if (result.ok) throw new Error('expected the theme to be rejected');
  return result.error;
};

const roundTrip = (theme: Theme): unknown => JSON.parse(serialiseTheme(theme));

describe('parseTheme accepts valid themes', () => {
  it.each([
    ['minimal (empty parts, fonts, icons)', minimal],
    ['full (every section filled)', full],
  ])('accepts and round-trips a %s theme unchanged', (_label, make) => {
    const theme = make();
    const result = parseTheme(roundTrip(theme));
    expect(result).toEqual({ ok: true, value: theme });
  });

  it('keeps fields it does not know, so a newer app version loses nothing (forward compatibility)', () => {
    const raw = { ...minimal(), futureFeature: { sparkle: true } };
    const result = parseTheme(roundTrip(raw));
    expect(result.ok && (result.value as unknown as Record<string, unknown>).futureFeature).toEqual({ sparkle: true });
  });

  it('accepts uppercase hex in colours but stores it lowercase (invariant 5)', () => {
    const raw = minimal();
    raw.colours.text = '#FFFFFF';
    const result = parseTheme(raw);
    expect(result.ok && result.value.colours.text).toBe('#ffffff');
  });
});

describe('parseTheme rejects broken themes with readable messages', () => {
  it('a missing colour role', () => {
    const raw = minimal() as unknown as { colours: Record<string, string> };
    delete raw.colours.subtext;
    expect(errorsOf(raw)).toContain('colours.subtext is missing.');
  });

  it('a bad hex', () => {
    const raw = minimal();
    raw.colours.text = '#12';
    expect(errorsOf(raw)).toContain('colours.text "#12" is not a colour: expected #rrggbb, for example #1db954.');
  });

  it('an unknown mode', () => {
    expect(errorsOf({ ...minimal(), mode: 'dusk' })).toContain('mode must be "dark" or "light", not "dusk".');
  });

  it('an unknown part, naming it', () => {
    const raw = { ...minimal(), parts: { 'song-titles': {}, sparkles: { size: 12 } } };
    expect(errorsOf(raw)).toContain('parts.sparkles is not a part Morphfy JS Atelier knows.');
  });

  it('an unknown icon, naming it', () => {
    const raw = { ...minimal(), icons: { rocket: { asset: 'pack:rounded/rocket', mode: 'mask' } } };
    expect(errorsOf(raw)).toContain('icons.rocket is not an icon Morphfy JS Atelier knows.');
  });

  it('a part that uses a font the theme does not list', () => {
    const raw = { ...minimal(), parts: { 'song-titles': { font: 'comic-neue' } } };
    expect(errorsOf(raw)).toContain('parts.song-titles.font "comic-neue" is not one of this theme\'s fonts.');
  });

  it('values out of range, each with its allowed range', () => {
    const raw = {
      ...full(),
      wallpaper: { ...full().wallpaper, blur: 100, dim: 0.95 },
      parts: { headings: { weight: 450 } },
    };
    const errors = errorsOf(raw);
    expect(errors).toContain('wallpaper.blur must be a number from 0 to 64, not 100.');
    expect(errors).toContain('wallpaper.dim must be a number from 0 to 0.9, not 0.95.');
    expect(errors).toContain('parts.headings.weight must be one of 100, 200, … 900, not 450.');
  });

  it.each([
    '../../Windows/system.ini',
    'C:/secret.jpg',
    '/etc/passwd',
    'images/../../x.jpg',
    'images\\a.jpg',
    'images/',
  ])('a file path that could leave the app folder or is malformed: %j', (path) => {
    const raw = { ...full(), wallpaper: { ...full().wallpaper, image: path } };
    expect(errorsOf(raw).some((e) => e.startsWith('wallpaper.image'))).toBe(true);
  });

  it('a file that is not a Morphfy JS Atelier theme at all', () => {
    expect(errorsOf('hello')).toEqual(['This is not a Morphfy JS Atelier theme (expected a JSON object).']);
    expect(errorsOf({ name: 'x' })).toEqual(['This is not a Morphfy JS Atelier theme (schemaVersion is missing).']);
  });

  it('a theme from a newer Morphfy JS Atelier, with advice', () => {
    expect(errorsOf({ ...minimal(), schemaVersion: 2 })).toEqual([
      'This theme was made by a newer Morphfy JS Atelier (format 2; this app reads format 1). Update Morphfy JS Atelier to open it.',
    ]);
  });

  it('a bad id, name and timestamps', () => {
    const errors = errorsOf({ ...minimal(), id: 'Has Spaces', name: '', createdAt: 'yesterday' });
    expect(errors).toContain(
      'id "Has Spaces" must be lowercase words joined by "-" and end with 4 hex characters, like "midnight-7f3a".',
    );
    expect(errors).toContain('name must be 1 to 40 characters.');
    expect(errors).toContain('createdAt "yesterday" is not a date and time like 2026-12-10T12:00:00Z.');
  });

  it('a name with line breaks (it is written into color.ini and user.css comments)', () => {
    expect(errorsOf({ ...minimal(), name: 'Two\nlines' })).toEqual([
      'name must be on one line (no line breaks or tab characters).',
    ]);
  });

  it('lists every problem at once, not just the first', () => {
    const raw = minimal();
    raw.colours.text = 'nope';
    raw.colours.main = 'nope';
    expect(errorsOf({ ...raw, mode: 'dim' })).toHaveLength(3);
  });
});

describe('parseTheme: every check has a readable message', () => {
  type Raw = Record<string, unknown>;
  const edit = (make: () => Theme, change: (raw: Raw) => void) => () => {
    const raw = structuredClone(make()) as unknown as Raw;
    change(raw);
    return raw;
  };
  const sub = (raw: Raw, key: string) => raw[key] as Raw;
  const firstFont = (raw: Raw) => (raw.fonts as Raw[])[0] as Raw;

  it.each<[string, () => Raw, string]>([
    [
      'schemaVersion 0',
      edit(minimal, (r) => (r.schemaVersion = 0)),
      'schemaVersion must be a whole number of at least 1, not 0.',
    ],
    [
      'schemaVersion as text',
      edit(minimal, (r) => (r.schemaVersion = '1')),
      'schemaVersion must be a whole number of at least 1, not "1".',
    ],
    [
      'adjustments not a list',
      edit(minimal, (r) => (r.adjustments = 'none')),
      'adjustments must be a list of sentences.',
    ],
    ['builtIn not true/false', edit(minimal, (r) => (r.builtIn = 'yes')), 'builtIn must be true or false.'],
    ['source missing', edit(minimal, (r) => delete r.source), 'source is missing.'],
    ['source not an object', edit(minimal, (r) => (r.source = 'colour')), 'source must be an object.'],
    ['colours missing', edit(minimal, (r) => delete r.colours), 'colours is missing.'],
    [
      'unknown source kind',
      edit(minimal, (r) => (sub(r, 'source').kind = 'video')),
      'source.kind must be one of "colour", "template", "photo", not "video".',
    ],
    [
      'unknown fill',
      edit(minimal, (r) => (sub(r, 'source').fill = 'pastel')),
      'source.fill must be one of "deep", "rich", "light", not "pastel".',
    ],
    [
      'bad template id',
      edit(minimal, (r) => (r.source = { kind: 'template', templateId: 'Neon Nights' })),
      'source.templateId "Neon Nights" must be lowercase words joined by "-".',
    ],
    [
      'bad template seed',
      edit(minimal, (r) => (r.source = { kind: 'template', templateId: 'neon', seed: 'pink' })),
      'source.seed "pink" is not a colour: expected #rrggbb, for example #1db954.',
    ],
    [
      'accent index out of range',
      edit(full, (r) => (sub(r, 'source').accentIndex = 99)),
      'source.accentIndex must be a whole number from 0 to 15, not 99.',
    ],
    ['wallpaper not an object', edit(minimal, (r) => (r.wallpaper = true)), 'wallpaper must be an object.'],
    [
      'wallpaper.enabled missing',
      edit(full, (r) => delete sub(r, 'wallpaper').enabled),
      'wallpaper.enabled is missing.',
    ],
    [
      'unknown filter',
      edit(full, (r) => (sub(r, 'wallpaper').filter = 'sepia')),
      'wallpaper.filter must be one of "original", "black-and-white", "duotone", "vivid", "faded", not "sepia".',
    ],
    ['fonts missing', edit(minimal, (r) => delete r.fonts), 'fonts is missing.'],
    ['fonts not a list', edit(minimal, (r) => (r.fonts = {})), 'fonts must be a list.'],
    ['font not an object', edit(minimal, (r) => (r.fonts = ['Inter'])), 'fonts[0] must be an object.'],
    [
      'font id listed twice',
      edit(full, (r) => ((r.fonts as Raw[])[1] = { ...firstFont(r) })),
      'fonts[1].id "inter" is listed twice.',
    ],
    [
      'bad font id',
      edit(full, (r) => (firstFont(r).id = 'Inter Bold')),
      'fonts[0].id "Inter Bold" must be lowercase words joined by "-".',
    ],
    [
      'empty font family',
      edit(full, (r) => (firstFont(r).family = ' ')),
      'fonts[0].family must be 1 to 80 characters.',
    ],
    [
      'no font weights',
      edit(full, (r) => (firstFont(r).weights = [])),
      'fonts[0].weights must list at least one weight.',
    ],
    ['embedded font without a file', edit(full, (r) => delete firstFont(r).file), 'fonts[0].file is missing.'],
    ['parts not an object', edit(minimal, (r) => (r.parts = [])), 'parts must be an object.'],
    [
      'part style not an object',
      edit(minimal, (r) => (r.parts = { lyrics: 'big' })),
      'parts.lyrics must be an object.',
    ],
    [
      'part copied from a bad id',
      edit(minimal, (r) => (r.parts = { lyrics: { from: 'Neon!' } })),
      'parts.lyrics.from "Neon!" must be a template id.',
    ],
    [
      'part weight left empty',
      edit(minimal, (r) => (r.parts = { lyrics: { weight: undefined } })),
      'parts.lyrics.weight must be one of 100, 200, … 900, not nothing.',
    ],
    [
      'part off not true/false',
      edit(minimal, (r) => (r.parts = { lyrics: { off: 1 } })),
      'parts.lyrics.off must be true or false.',
    ],
    [
      'part border not an object',
      edit(minimal, (r) => (r.parts = { cards: { border: 2 } })),
      'parts.cards.border must be an object.',
    ],
    [
      'icon not an object',
      edit(minimal, (r) => (r.icons = { play: 'pack:rounded/play' })),
      'icons.play must be an object.',
    ],
    [
      'icon from the internet',
      edit(minimal, (r) => (r.icons = { play: { asset: 'https://x.test/p.svg', mode: 'mask' } })),
      'icons.play.asset "https://x.test/p.svg" must be a pack icon like pack:rounded/play or a file under assets/.',
    ],
    [
      'icon from the photos folder',
      edit(minimal, (r) => (r.icons = { play: { asset: 'images/p.png', mode: 'picture' } })),
      'icons.play.asset "images/p.png" must be a pack icon like pack:rounded/play or a file under assets/.',
    ],
    [
      'unknown icon mode',
      edit(minimal, (r) => (r.icons = { play: { asset: 'pack:rounded/play', mode: 'tint' } })),
      'icons.play.mode must be "mask" or "picture", not "tint".',
    ],
  ])('%s', (_label, make, message) => {
    expect(errorsOf(make())).toContain(message);
  });

  it('accepts a template source with and without a seed', () => {
    for (const source of [
      { kind: 'template', templateId: 'neon-nights' },
      { kind: 'template', templateId: 'neon-nights', seed: '#FF00AA' },
    ]) {
      const result = parseTheme({ ...minimal(), source });
      expect(result.ok).toBe(true);
    }
  });
});

describe('migrateTheme (the schemaVersion hook)', () => {
  it('leaves a current-format theme as it is', () => {
    const raw = { schemaVersion: 1, name: 'x' };
    expect(migrateTheme(raw, 1)).toEqual({ ok: true, value: raw });
  });

  it('applies each upgrade step in order and stamps the new version', () => {
    const steps = { 0: (r: Record<string, unknown>) => ({ ...r, renamed: r.old }) };
    expect(migrateTheme({ schemaVersion: 0, old: 'kept' }, 0, steps, 1)).toEqual({
      ok: true,
      value: { schemaVersion: 1, old: 'kept', renamed: 'kept' },
    });
  });

  it('says so when no upgrade exists for a format', () => {
    expect(migrateTheme({ schemaVersion: 0 }, 0, {}, 1)).toEqual({
      ok: false,
      error: ['No upgrade from theme format 0 exists.'],
    });
  });
});

describe('serialiseTheme', () => {
  it('writes pretty-printed JSON and never writes builtIn (built-in templates are not saved)', () => {
    const text = serialiseTheme({ ...minimal(), builtIn: true });
    expect(text).toContain('\n  "schemaVersion": 1');
    expect(text).not.toContain('builtIn');
    expect(text.endsWith('\n')).toBe(true);
  });
});

describe('the force flag on a part style (ADR-0019)', () => {
  const withForce = (force: unknown) => {
    const theme = JSON.parse(JSON.stringify(minimal())) as { parts: Record<string, unknown> };
    theme.parts['song-titles'] = { size: 18, force };
    return theme;
  };

  it('accepts force: true and force: false', () => {
    for (const force of [true, false]) {
      const result = parseTheme(withForce(force));
      expect(result.ok && result.value.parts['song-titles']?.force).toBe(force);
    }
  });

  it('rejects anything else with a readable message', () => {
    const result = parseTheme(withForce('yes'));
    expect(!result.ok && result.error.some((m) => m.includes('parts.song-titles.force'))).toBe(true);
  });

  it('survives writing and reading the file again', () => {
    const parsed = parseTheme(withForce(true));
    if (!parsed.ok) throw new Error('not valid');
    const again = parseTheme(JSON.parse(serialiseTheme(parsed.value)));
    expect(again.ok && again.value.parts['song-titles']?.force).toBe(true);
  });
});

describe('menus (glass menus, ADR-0021): one optional field, format stays v1', () => {
  const withMenus = (menus: unknown): unknown => ({ ...minimal(), menus });

  it('accepts and round-trips a frosted and a tinted look unchanged', () => {
    for (const menus of [
      { style: 'frosted', clarity: 0.45, blur: 14 },
      { style: 'tinted', clarity: 0.35, blur: 0 },
      { style: 'normal', clarity: 0, blur: 0 },
    ]) {
      const parsed = parseTheme(withMenus(menus));
      expect(parsed.ok && parsed.value.menus).toEqual(menus);
      const again = parseTheme(JSON.parse(serialiseTheme({ ...minimal(), menus } as Theme)));
      expect(again.ok && again.value.menus).toEqual(menus);
    }
  });

  it('regression: a design saved before glass menus still opens, has no menus, and is written back without them', () => {
    const parsed = parseTheme(JSON.parse(serialiseTheme(minimal())));
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect('menus' in parsed.value).toBe(false);
      expect(serialiseTheme(parsed.value)).not.toContain('menus');
    }
  });

  it.each([
    [
      { style: 'glass', clarity: 0.4, blur: 5 },
      'menus.style must be one of "normal", "frosted", "tinted", not "glass".',
    ],
    [{ style: 'frosted', clarity: 0.95, blur: 5 }, 'menus.clarity must be a number from 0 to 0.85, not 0.95.'],
    [{ style: 'frosted', clarity: -0.1, blur: 5 }, 'menus.clarity must be a number from 0 to 0.85, not -0.1.'],
    [{ style: 'frosted', clarity: 0.4, blur: 50 }, 'menus.blur must be a number from 0 to 40, not 50.'],
    [{ clarity: 0.4, blur: 5 }, 'menus.style is missing.'],
    [true, 'menus must be an object.'],
  ])('explains a bad menus value in plain words: %j', (menus, message) => {
    const parsed = parseTheme(withMenus(menus));
    expect(parsed.ok ? [] : parsed.error).toContain(message);
  });
});

describe('buttons (glass buttons, ADR-0022): one optional field, format stays v1', () => {
  const withButtons = (buttons: unknown): unknown => ({ ...minimal(), buttons });

  it('round-trips a glass choice', () => {
    for (const buttons of [
      { glass: ['top-bar', 'library', 'player'], clarity: 0.45, blur: 14 },
      { glass: [], clarity: 0, blur: 0 },
      { glass: ['top-bar'], tinted: ['library', 'player'], clarity: 0.45, blur: 14 },
    ]) {
      const parsed = parseTheme(withButtons(buttons));
      expect(parsed.ok && parsed.value.buttons).toEqual(buttons);
      const again = parseTheme(JSON.parse(serialiseTheme({ ...minimal(), buttons } as Theme)));
      expect(again.ok && again.value.buttons).toEqual(buttons);
    }
  });

  it('regression: a design saved before glass buttons still opens and is written back without them', () => {
    const parsed = parseTheme(minimal());
    expect(parsed.ok && 'buttons' in parsed.value).toBe(false);
    expect(serialiseTheme(minimal())).not.toContain('"buttons"');
  });

  it.each([
    ['not an object', 'glass', 'buttons'],
    ['an unknown group', { glass: ['sidebar'], clarity: 0.4, blur: 10 }, 'buttons.glass'],
    ['a group twice', { glass: ['player', 'player'], clarity: 0.4, blur: 10 }, 'buttons.glass'],
    ['glass not a list', { glass: 'player', clarity: 0.4, blur: 10 }, 'buttons.glass'],
    ['an unknown tinted group', { glass: [], tinted: ['sidebar'], clarity: 0.4, blur: 10 }, 'buttons.tinted'],
    [
      'a group both glass and tinted',
      { glass: ['player'], tinted: ['player'], clarity: 0.4, blur: 10 },
      'buttons.tinted',
    ],
    ['too clear', { glass: ['player'], clarity: 0.9, blur: 10 }, 'buttons.clarity'],
    ['too blurred', { glass: ['player'], clarity: 0.4, blur: 41 }, 'buttons.blur'],
  ])('says in plain words what is wrong: %s', (_name, buttons, where) => {
    const parsed = parseTheme(withButtons(buttons));
    expect(parsed.ok).toBe(false);
    expect(!parsed.ok && parsed.error.join(' ')).toContain(where);
  });
});

describe('gradient (background gradient, ADR-0024): one optional field, format stays v1', () => {
  const withGradient = (gradient: unknown): unknown => ({ ...minimal(), gradient });

  it('round-trips a gradient and stores its colours in lowercase', () => {
    const parsed = parseTheme(withGradient({ colours: ['#130F40', '#c724b1'], angle: 160, dim: 0.35 }));
    expect(parsed.ok && parsed.value.gradient).toEqual({ colours: ['#130f40', '#c724b1'], angle: 160, dim: 0.35 });
  });

  it.each([
    [{ colours: ['#000000'], angle: 0, dim: 0 }, 'gradient.colours'],
    [{ colours: ['#000000', '#111111', '#222222', '#333333', '#444444'], angle: 0, dim: 0 }, 'gradient.colours'],
    [{ colours: ['#000000', 'red'], angle: 0, dim: 0 }, 'gradient.colours[1]'],
    [{ colours: ['#000000', '#ffffff'], angle: 361, dim: 0 }, 'gradient.angle'],
    [{ colours: ['#000000', '#ffffff'], angle: 0, dim: 1 }, 'gradient.dim'],
    ['rainbow', 'gradient'],
  ])('refuses %j and names the field', (gradient, path) => {
    const parsed = parseTheme(withGradient(gradient));
    expect(parsed.ok).toBe(false);
    expect(!parsed.ok && parsed.error.join(' ')).toContain(path);
  });
});

describe('hover labels (ADR-0026): one optional field, format stays v1', () => {
  it('accepts solid and frosted and writes them back', () => {
    for (const hoverLabels of ['solid', 'frosted'] as const) {
      const parsed = parseTheme({ ...minimal(), hoverLabels });
      expect(parsed.ok && parsed.value.hoverLabels).toBe(hoverLabels);
      const again = parseTheme(JSON.parse(serialiseTheme({ ...minimal(), hoverLabels })));
      expect(again.ok && again.value.hoverLabels).toBe(hoverLabels);
    }
  });

  it('refuses anything else, and a design without the field has none', () => {
    expect(errorsOf({ ...minimal(), hoverLabels: 'glitter' }).join(' ')).toContain('hoverLabels');
    const parsed = parseTheme(minimal());
    expect(parsed.ok && 'hoverLabels' in parsed.value).toBe(false);
  });
});
