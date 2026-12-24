import { describe, expect, it } from 'vitest';
import { render as renderTheme } from './render.testkit';
import { renderSpicetifyTheme } from './render';
import { renderMenuCss, renderMenuHoverCss } from './menus';
import { renderButtonCss } from './buttons';
import { PANEL_ALPHA, VIGNETTE_ALPHA } from './wallpaper';
import { schemeFromSeed } from './scheme';
import type { FontRef, Theme } from './theme';

/** A fixed theme so the snapshots never change by accident. */
function spotifyGreen(overrides: Partial<Theme> = {}): Theme {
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
    ...overrides,
  };
}

describe('renderSpicetifyTheme: color.ini', () => {
  it('matches the reviewed snapshot for a fixed theme', async () => {
    await expect(renderSpicetifyTheme(spotifyGreen()).colorIni).toMatchFileSnapshot(
      '__snapshots__/spotify-green.color.ini',
    );
  });

  it('has one section named after the theme id, every role, hex without "#" (Spicetify format, spike finding 4)', () => {
    const { colorIni } = renderSpicetifyTheme(spotifyGreen());
    expect(colorIni.match(/^\[.*\]$/gm)).toEqual(['[spotify-green-1a2b]']);
    expect(colorIni).toMatch(/^button {13}= 1db954$/m);
    expect(colorIni.match(/^[a-z-]+ += [0-9a-f]{6}$/gm)).toHaveLength(18);
    expect(colorIni).not.toContain('#1db954');
  });
});

describe('renderSpicetifyTheme: user.css', () => {
  it('matches the reviewed snapshot for a fixed theme', async () => {
    await expect(renderSpicetifyTheme(spotifyGreen()).userCss).toMatchFileSnapshot(
      '__snapshots__/spotify-green.user.css',
    );
  });

  it("bridges Spotify's Encore tokens to the colour roles (spike finding 1)", () => {
    const css = renderTheme(spotifyGreen());
    const base = css.block('.encore-dark-theme,\n.encore-dark-theme .encore-base-set');
    expect(base).toContain('--background-base: var(--spice-main);');
    expect(base).toContain('--text-base: var(--spice-text);');
    expect(base).toContain('--text-subdued: var(--spice-subtext);');
    expect(base).toContain('--essential-bright-accent: var(--spice-button);');
    expect(base).toContain('--background-tinted-base: rgba(var(--spice-rgb-text), 0.1);');
    const frame = css.block('.encore-dark-theme .encore-app-frame-set,\n.encore-dark-theme .encore-muted-accent-set');
    expect(frame).toContain('--background-base: var(--spice-sidebar);');
    const accent = css.block('.encore-dark-theme .encore-bright-accent-set');
    expect(accent).toContain('--background-base: var(--spice-button);');
    expect(css.block('.Root__now-playing-bar,\n.main-nowPlayingBar-nowPlayingBar')).toContain(
      'background-color: var(--spice-player);',
    );
  });

  it('labels the accent black or white, whichever reads better (rule C4)', () => {
    const light = renderTheme(spotifyGreen()).block('.encore-dark-theme .encore-bright-accent-set');
    expect(light).toContain('--text-base: #000000;');
    const darkAccent = spotifyGreen({ colours: { ...spotifyGreen().colours, button: '#3b0a8f' } });
    expect(renderTheme(darkAccent).block('.encore-dark-theme .encore-bright-accent-set')).toContain(
      '--text-base: #ffffff;',
    );
  });

  it('paints the album-art areas in theme colours (owner choice, visual-design.md §2)', () => {
    const css = renderTheme(spotifyGreen());
    const lyrics = css.blockContaining('.lyrics-lyrics-container');
    expect(lyrics).toContain('--lyrics-color-active: var(--spice-text) !important;');
    expect(lyrics).toContain('--lyrics-color-inactive: var(--spice-subtext) !important;');
    expect(lyrics).toContain('--lyrics-color-background: var(--spice-main) !important;');
    const headers = css.blockContaining('.main-entityHeader-backgroundColor');
    expect(headers).toContain('background-color: var(--spice-main) !important;');
    expect(headers).toContain('.main-home-homeHeader');
    expect(css.blockContaining('.main-nowPlayingView-gradient')).toContain('background: none !important;');
  });

  it('keeps hashed, version-fragile class names in one marked block at the end', () => {
    const { userCss } = renderSpicetifyTheme(spotifyGreen());
    const marker = userCss.indexOf('Version-fragile');
    expect(marker).toBeGreaterThan(0);
    expect(userCss.slice(0, marker)).not.toMatch(/\.[A-Za-z0-9]{20}\b/);
    expect(userCss.slice(marker)).toContain('.j8oFhNN4kf7WmRXv9rNf');
  });
});

describe('renderSpicetifyTheme: safety and determinism', () => {
  it('a design name cannot break out of the CSS comment', () => {
    const { userCss } = renderSpicetifyTheme(spotifyGreen({ name: 'Evil */ body{display:none} /*' }));
    expect(userCss).not.toContain('*/ body');
    expect(userCss.split('*/')[0]).toContain('Evil');
  });

  it('regression: a design name cannot add lines or sections to color.ini', () => {
    const { colorIni } = renderSpicetifyTheme(spotifyGreen({ name: 'Two\n[hijack]\ntext = 000000' }));
    expect(colorIni.match(/^\[.*\]$/gm)).toEqual(['[spotify-green-1a2b]']);
    expect(colorIni.match(/^text /gm)).toHaveLength(1);
  });

  it('is deterministic: the same theme gives byte-identical files', () => {
    expect(renderSpicetifyTheme(spotifyGreen())).toEqual(renderSpicetifyTheme(spotifyGreen()));
  });

  it('follows the colours: a different theme changes color.ini but the bridge stays the same', () => {
    const purple = spotifyGreen({ colours: schemeFromSeed('#7b2cbf', 'dark').colours });
    expect(renderSpicetifyTheme(purple).colorIni).not.toBe(renderSpicetifyTheme(spotifyGreen()).colorIni);
    expect(renderTheme(purple).block('.encore-dark-theme,\n.encore-dark-theme .encore-base-set')).toBe(
      renderTheme(spotifyGreen()).block('.encore-dark-theme,\n.encore-dark-theme .encore-base-set'),
    );
  });
});

describe('renderSpicetifyTheme: photo wallpaper (I-004 U-02)', () => {
  const picture = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQ==';
  const withWallpaper = (overrides: Partial<NonNullable<Theme['wallpaper']>> = {}) =>
    spotifyGreen({
      wallpaper: {
        enabled: true,
        image: 'images/ab12.jpg',
        blur: 16,
        dim: 0.55,
        filter: 'original',
        grain: 0,
        ...overrides,
      },
    });

  it('matches the reviewed snapshot (defaults: 16 px blur, 55 % darken, no filter)', async () => {
    await expect(renderSpicetifyTheme(withWallpaper(), { wallpaper: picture }).userCss).toMatchFileSnapshot(
      '__snapshots__/spotify-green-wallpaper.user.css',
    );
  });

  it('puts the photo on the page and blurs it in the window frame (spike finding 5)', () => {
    const css = renderTheme(withWallpaper(), { wallpaper: picture });
    expect(css.block('body')).toContain(`url("${picture}")`);
    const frame = css.block('.Root__top-container');
    expect(frame).toContain('background-color: rgba(var(--spice-rgb-sidebar), 0.55) !important;');
    expect(frame).toContain('backdrop-filter: blur(16px);');
    expect(frame).not.toContain('background-image');
  });

  it('regression: playlist, album and artist headers and the Home header are see-through, not a solid square over the photo', () => {
    // The theme paints these solid (section 5). On the photo they must not, or a dark block hides the wallpaper (owner, 2026-12-11).
    const { userCss } = renderSpicetifyTheme(withWallpaper(), { wallpaper: picture });
    const wallpaperPart = userCss.slice(userCss.indexOf('/* 7. Photo wallpaper'));
    const rule = /([^{}]*\.main-entityHeader-backgroundColor[^{}]*)\{([^{}]*)\}/.exec(wallpaperPart);
    expect(rule, 'a header rule inside the wallpaper section').not.toBeNull();
    const [, selectors = '', body = ''] = rule ?? [];
    for (const selector of [
      '.main-entityHeader-backgroundColor[data-seamless-gradient]',
      '.main-actionBarBackground-background',
      '.playlist-playlist-actionBarBackground-background',
      '.main-home-homeHeader',
    ]) {
      expect(selectors, selector).toContain(selector);
    }
    expect(body).toContain('background-color: transparent !important;');
    expect(body).toContain('background-image: none !important;');
  });

  it('adds no header rule when the wallpaper is off (the solid theme headers stay)', () => {
    const { userCss } = renderSpicetifyTheme(spotifyGreen());
    expect(userCss).not.toContain('data-seamless-gradient');
  });

  it('makes the panels see-through with the same strengths rule C6 checks', () => {
    const css = renderTheme(withWallpaper(), { wallpaper: picture });
    const panels = css.blocks('.encore-dark-theme,\n.encore-dark-theme .encore-base-set').at(-1) ?? '';
    expect(panels).toContain(`--background-base: rgba(var(--spice-rgb-main), ${String(PANEL_ALPHA.main)});`);
    expect(panels).toContain(
      `--background-highlight: rgba(var(--spice-rgb-highlight), ${String(PANEL_ALPHA.highlight)});`,
    );
    const player = css.blocks('.Root__now-playing-bar,\n.main-nowPlayingBar-nowPlayingBar').at(-1) ?? '';
    expect(player).toContain(`rgba(var(--spice-rgb-player), ${String(PANEL_ALPHA.player)}) !important`);
  });

  it('applies the chosen look in the same filter list as the blur', () => {
    const css = renderTheme(withWallpaper({ filter: 'vivid', blur: 24 }), { wallpaper: picture });
    expect(css.block('.Root__top-container')).toContain('backdrop-filter: blur(24px) saturate(1.7) contrast(1.1);');
  });

  it('Duotone colours the photo with the theme colour; Faded adds dark edges', () => {
    const duotone = renderTheme(withWallpaper({ filter: 'duotone' }), { wallpaper: picture }).block('body');
    expect(duotone).toContain('linear-gradient(var(--spice-button), var(--spice-button))');
    expect(duotone).toContain('background-blend-mode: color, normal;');
    const faded = renderTheme(withWallpaper({ filter: 'faded' }), { wallpaper: picture }).block('body');
    expect(faded).toContain(`rgba(0, 0, 0, ${String(VIGNETTE_ALPHA)}) 100%)`);
  });

  it('film grain is a noise layer on the frame at the chosen strength', () => {
    const frame = renderTheme(withWallpaper({ grain: 0.35 }), { wallpaper: picture }).block('.Root__top-container');
    // Strength 0.35 × GRAIN_MAX_ALPHA (0.2) = 0.07 opacity of opaque grey noise.
    expect(frame).toMatch(/background-image: url\("data:image\/svg\+xml,[^"]*opacity%3D'0\.07'/);
    expect(frame).not.toContain('<');
  });

  it('adds nothing when the wallpaper is switched off', () => {
    const off = renderSpicetifyTheme(withWallpaper({ enabled: false })).userCss;
    expect(off).toBe(renderSpicetifyTheme(spotifyGreen()).userCss);
  });

  it('refuses to turn the wallpaper on without its picture', () => {
    expect(() => renderSpicetifyTheme(withWallpaper())).toThrow(
      'The wallpaper is on but its picture was not provided.',
    );
  });

  it('refuses anything but a plain image data URI (no way to break out of the CSS)', () => {
    for (const bad of [
      'data:image/jpeg;base64,AAA") } body { display: none',
      'https://example.test/x.jpg',
      'data:text/css;base64,AAAA',
    ]) {
      expect(() => renderSpicetifyTheme(withWallpaper(), { wallpaper: bad })).toThrow(
        'The wallpaper picture must be a base64 JPEG, PNG or WebP data URI.',
      );
    }
  });
});

describe('renderSpicetifyTheme: part styles (I-006 U-01)', () => {
  // A Windows font: used by name, so these tests need no font file (embedding is tested in the fonts block below).
  const windowsFont: FontRef = { id: 'bahnschrift', family: 'Bahnschrift', source: 'windows', weights: [400, 700] };
  const styled = (parts: Theme['parts'], fonts: Theme['fonts'] = [windowsFont]) => spotifyGreen({ parts, fonts });
  const every = styled({
    'song-titles': {
      font: 'bahnschrift',
      size: 15,
      weight: 700,
      colour: '#ffeecc',
      shadow: { x: 0, y: 2, blur: 8, colour: '#000000', opacity: 0.4 },
      glow: { blur: 12, colour: '#ff00aa', opacity: 0.6 },
    },
    cards: {
      colour: '#16251a',
      radius: 12,
      spacing: 6,
      border: { width: 1, colour: '#334455', style: 'dashed' },
      shadow: { x: 0, y: 4, blur: 16, colour: '#000000', opacity: 0.5 },
    },
    'play-button': { colour: '#ffd400', radius: 999, glow: { blur: 10, colour: '#ffd400', opacity: 0.7 } },
    'round-buttons': { colour: '#ffffff', glow: { blur: 6, colour: '#1db954', opacity: 0.8 } },
  });

  it('matches the reviewed snapshot (every property on at least one part)', async () => {
    await expect(renderSpicetifyTheme(every).userCss).toMatchFileSnapshot('__snapshots__/spotify-green-parts.user.css');
  });

  it('text parts: font, size, weight, colour, shadow and glow, on the text and inside it', () => {
    const rule = renderTheme(every).block(
      '.main-trackList-rowMainContentTitle,\n.main-trackList-rowMainContentTitle *',
    );
    expect(rule).toContain('font-family: "Bahnschrift", sans-serif !important;');
    expect(rule).toContain('font-size: 15px !important;');
    expect(rule).toContain('font-weight: 700 !important;');
    expect(rule).toContain('color: #ffeecc !important;');
    expect(rule).toContain(
      'text-shadow: 0px 2px 8px rgba(0, 0, 0, 0.4), 0px 0px 12px rgba(255, 0, 170, 0.6) !important;',
    );
  });

  it('surfaces: background colour, corners, spacing, border and shadow', () => {
    const rule = renderTheme(every).block('[data-encore-id="card"],\n.main-card-cardContainer');
    expect(rule).toContain('background-color: #16251a !important;');
    expect(rule).toContain('border-radius: 12px !important;');
    expect(rule).toContain('padding: 6px !important;');
    expect(rule).toContain('border: 1px dashed #334455 !important;');
    expect(rule).toContain('box-shadow: 0px 4px 16px rgba(0, 0, 0, 0.5) !important;');
  });

  it('buttons get a black or white label, whichever reads better (rule C4); icons glow with a drop shadow', () => {
    const play = renderTheme(every).block('.main-playButton-PlayButton button');
    expect(play).toContain('background-color: #ffd400 !important;');
    expect(play).toContain('color: #000000 !important;');
    const icons = renderTheme(every).blockContaining('[data-testid="control-button-playpause"]');
    expect(icons).toContain('filter: drop-shadow(0px 0px 6px rgba(29, 185, 84, 0.8)) !important;');
  });

  it('writes only what a part allows (lyrics keep the theme colours; Everything has no size)', () => {
    const css = renderSpicetifyTheme(
      styled({ lyrics: { colour: '#ff0000', size: 30 }, everything: { size: 20, weight: 500 } }),
    ).userCss;
    expect(css).toContain('font-size: 30px !important;');
    expect(css).not.toContain('#ff0000');
    expect(css).not.toContain('font-size: 20px');
    expect(css).toContain('.Root__top-container *');
  });

  it('a switched-off part adds nothing; no parts add no section', () => {
    expect(renderSpicetifyTheme(styled({ cards: { off: true, radius: 12 } })).userCss).toBe(
      renderSpicetifyTheme(spotifyGreen()).userCss,
    );
  });

  it('makes an unreadable part colour readable before writing it (even from a hand-edited file)', () => {
    const rule = renderTheme(styled({ 'song-titles': { colour: '#203020' } })).block(
      '.main-trackList-rowMainContentTitle,\n.main-trackList-rowMainContentTitle *',
    );
    expect(rule).not.toContain('#203020');
  });

  it('a font name cannot break out of the CSS', () => {
    const evil = { ...windowsFont, family: 'X", sans-serif; } body { display: none } .a { font-family: "' };
    const css = renderSpicetifyTheme(styled({ headings: { font: 'bahnschrift' } }, [evil])).userCss;
    expect(css).not.toMatch(/body\s*\{|display:\s*none/);
    expect(css).toContain('font-family: "X sans-serif  body  display none  .a  font-family", sans-serif !important;');
  });
});

describe('renderSpicetifyTheme: fonts (I-006 U-02)', () => {
  const woff2 = 'data:font/woff2;base64,d09GMgABAAAAAA==';
  const fonts: Theme['fonts'] = [
    { id: 'inter', family: 'Inter', source: 'bundled', file: 'assets/fonts/inter.woff2', weights: [400, 700] },
    { id: 'fraunces', family: 'Fraunces', source: 'google', file: 'assets/fonts/fraunces.woff2', weights: [600] },
    { id: 'segoe-ui', family: 'Segoe UI', source: 'windows', weights: [400] },
    { id: 'unused', family: 'Unused', source: 'upload', file: 'assets/fonts/unused.woff2', weights: [400] },
  ];
  const theme = spotifyGreen({
    fonts,
    parts: {
      'song-titles': { font: 'inter' },
      'big-headings': { font: 'fraunces' },
      headings: { font: 'segoe-ui' },
      cards: { off: true },
    },
  });
  const assets = { fonts: { inter: woff2, fraunces: woff2 } };

  it('matches the reviewed snapshot of the font block', async () => {
    const css = renderSpicetifyTheme(theme, assets).userCss;
    await expect(css.slice(css.indexOf('/* 9.'))).toMatchFileSnapshot('__snapshots__/fonts.user.css');
  });

  it('embeds each used font once, with the weights it provides', () => {
    const css = renderSpicetifyTheme(theme, assets).userCss;
    expect(css).toContain(
      `@font-face {\n  font-family: "Inter";\n  src: url("${woff2}") format("woff2");\n  font-weight: 400 700;\n  font-display: block;\n}`,
    );
    expect(css).toContain('font-family: "Fraunces";');
    expect(css).toContain('  font-weight: 600;\n');
    expect(css.match(/@font-face/g)).toHaveLength(2);
  });

  it('uses Windows fonts by name without embedding them, and skips fonts no part uses', () => {
    const css = renderSpicetifyTheme(theme, assets).userCss;
    expect(css).toContain('font-family: "Segoe UI", sans-serif !important;');
    expect(css).not.toContain('Unused');
  });

  it('a font used only by a switched-off part is not embedded', () => {
    const offTheme = spotifyGreen({ fonts, parts: { 'song-titles': { font: 'inter', off: true } } });
    expect(renderSpicetifyTheme(offTheme).userCss).not.toContain('@font-face');
  });

  it('names each file type the way CSS expects (TTF is "truetype", OTF is "opentype")', () => {
    const css = renderSpicetifyTheme(theme, {
      fonts: { inter: 'data:font/ttf;base64,AAEAAA==', fraunces: 'data:font/otf;base64,T1RUTw==' },
    }).userCss;
    expect(css).toContain('format("truetype");');
    expect(css).toContain('format("opentype");');
  });

  it('a font named by a part that cannot change its font (cards) is not embedded', () => {
    const cardsOnly = spotifyGreen({ fonts, parts: { cards: { font: 'inter', radius: 8 } } });
    expect(renderSpicetifyTheme(cardsOnly).userCss).not.toContain('@font-face');
  });

  it('refuses a used font whose file was not provided', () => {
    expect(() => renderSpicetifyTheme(theme, { fonts: { inter: woff2 } })).toThrow(
      'The font "Fraunces" is used but its file was not provided.',
    );
  });

  it('refuses anything but a plain font data URI', () => {
    expect(() =>
      renderSpicetifyTheme(theme, { fonts: { inter: woff2, fraunces: 'data:font/woff2;base64,AA") } *{x' } }),
    ).toThrow('The font "Fraunces" must be a base64 WOFF2, WOFF, TTF or OTF data URI.');
  });

  it('refuses a design too big for Spotify, saying what to do', () => {
    const big = `data:font/woff2;base64,${'A'.repeat(1_600_000)}`;
    expect(() => renderSpicetifyTheme(theme, { fonts: { inter: big, fraunces: woff2 } })).toThrow(
      /^This design is too big for Spotify \(1\.\d MB; the limit is 1\.5 MB\)\. Use fewer fonts or icons, or a smaller photo.$/,
    );
  });
});

describe('renderSpicetifyTheme: icons (I-007 U-01)', () => {
  const svg = 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciLz4=';
  const png = 'data:image/png;base64,iVBORw0KGgo=';
  const theme = spotifyGreen({
    icons: {
      play: { asset: 'pack:rounded/play', mode: 'mask' },
      logo: { asset: 'assets/icons/my-logo.png', mode: 'picture' },
    },
  });
  const assets = { icons: { play: svg, logo: png } };

  it('matches the reviewed snapshot of a mask icon and a full-colour icon', async () => {
    const css = renderSpicetifyTheme(theme, assets).userCss;
    await expect(css.slice(css.indexOf('/* 10.'))).toMatchFileSnapshot('__snapshots__/icons.user.css');
  });

  it('a mask icon takes the colour Spotify gives the button (currentColor), so it follows the theme', () => {
    const css = renderSpicetifyTheme(theme, assets).userCss;
    expect(css).toContain('background-color: currentColor !important;');
    expect(css).toContain(`-webkit-mask: url("${svg}") center / contain no-repeat !important;`);
    expect(css).toContain(`mask: url("${svg}") center / contain no-repeat !important;`);
  });

  it("a full-colour icon is drawn as a picture, and Spotify's own drawing is hidden for both", () => {
    const css = renderSpicetifyTheme(theme, assets).userCss;
    expect(css).toContain(`background: url("${png}") center / contain no-repeat !important;`);
    expect(css.match(/visibility: hidden !important;/g)).toHaveLength(2);
  });

  it('play and pause are told apart by the shape Spotify draws, not by its translated label', () => {
    const css = renderSpicetifyTheme(
      spotifyGreen({ icons: { pause: { asset: 'pack:rounded/pause', mode: 'mask' } } }),
      {
        icons: { pause: svg },
      },
    ).userCss;
    expect(css).toContain('path[d^="M2.7 1a.7.7"]');
    expect(css).not.toContain('aria-label');
  });

  it('no icons add no section', () => {
    expect(renderSpicetifyTheme(spotifyGreen({ icons: {} })).userCss).not.toContain('/* 10.');
  });

  it('an icon Spotify gives no stable marker yet (Now Playing view) draws nothing rather than something wrong', () => {
    const npv = spotifyGreen({ icons: { 'now-playing-view': { asset: 'pack:rounded/npv', mode: 'mask' } } });
    expect(renderSpicetifyTheme(npv, { icons: { 'now-playing-view': svg } }).userCss).not.toContain('/* 10.');
  });

  it('refuses an icon whose picture was not provided', () => {
    expect(() => renderSpicetifyTheme(theme, { icons: { play: svg } })).toThrow(
      'The icon "Spotify logo" is set but its picture was not provided.',
    );
  });

  it('refuses anything but a plain SVG, PNG or WebP data URI', () => {
    expect(() =>
      renderSpicetifyTheme(theme, { icons: { play: 'data:image/svg+xml;base64,AA") } *{x', logo: png } }),
    ).toThrow('The icon "Play" must be a base64 SVG, PNG or WebP data URI.');
  });
});

describe('renderSpicetifyTheme: the force flag (ADR-0019)', () => {
  const font: FontRef = { id: 'bahnschrift', family: 'Bahnschrift', source: 'windows', weights: [400, 700] };
  const themed = (parts: Theme['parts']) => spotifyGreen({ parts, fonts: [font] });
  const BOOST = ':not(#\\#)';

  it('a forced global font reaches the whole page, pop-ups outside Spotify’s main container included, with ID-level strength', () => {
    const css = renderSpicetifyTheme(themed({ everything: { font: 'bahnschrift', force: true } })).userCss;
    expect(css).toContain(`html body${BOOST},\nhtml body *${BOOST} {`);
    expect(css).toMatch(/html body \*:not\(#\\#\) \{\n {2}font-family: "Bahnschrift", sans-serif !important;/);
  });

  it('a forced text part is made stronger than any class-based rule Spotify has, on itself and inside it', () => {
    const css = renderSpicetifyTheme(themed({ 'song-titles': { size: 20, force: true } })).userCss;
    expect(css).toContain(
      `html body .main-trackList-rowMainContentTitle${BOOST},\nhtml body .main-trackList-rowMainContentTitle *${BOOST} {`,
    );
  });

  it('a forced surface is made stronger on itself only: its children keep their own looks', () => {
    const css = renderSpicetifyTheme(themed({ cards: { radius: 20, force: true } })).userCss;
    expect(css).toContain(`html body [data-encore-id="card"]${BOOST},\nhtml body .main-card-cardContainer${BOOST} {`);
    expect(css).not.toContain('.main-card-cardContainer *');
  });

  it('regression: without force the CSS is exactly what it was before the flag existed', () => {
    const plain = renderSpicetifyTheme(themed({ 'song-titles': { size: 20 } })).userCss;
    const off = renderSpicetifyTheme(themed({ 'song-titles': { size: 20, force: false } })).userCss;
    expect(off).toBe(plain);
    expect(plain).not.toContain(BOOST);
    expect(plain).toContain('.main-trackList-rowMainContentTitle,\n.main-trackList-rowMainContentTitle * {');
  });

  it('a switched-off part ignores force', () => {
    const css = renderSpicetifyTheme(themed({ 'song-titles': { off: true, size: 20, force: true } })).userCss;
    expect(css).not.toContain(BOOST);
  });
});

describe('glass menus in user.css (I-013, ADR-0021)', () => {
  const css = (overrides: Partial<Theme> = {}) => renderSpicetifyTheme(spotifyGreen(overrides)).userCss;

  it('regression: a design without the menus setting, and one set to Normal, render exactly the same text as before', () => {
    expect(css({ menus: { style: 'normal', clarity: 0.5, blur: 10 } })).toBe(css());
    expect(css()).not.toContain('Glass menus');
  });

  it('a frosted design gets the glass section, and nothing else in the file changes', () => {
    const plain = css();
    const glass = css({ menus: { style: 'frosted', clarity: 0.45, blur: 14 } });
    expect(glass).toContain('/* 7b. Glass menus');
    expect(glass).toContain('backdrop-filter: blur(14px)');
    expect(
      glass.replace(renderMenuCss(spotifyGreen().colours, { style: 'frosted', clarity: 0.45, blur: 14 }), ''),
    ).toBe(plain);
  });

  it('the glass section comes after the wallpaper and before the part styles, so the owner’s own menu colour (a part) still wins', () => {
    const photo = renderSpicetifyTheme(
      spotifyGreen({
        menus: { style: 'tinted', clarity: 0.35, blur: 0 },
        wallpaper: { enabled: true, image: 'images/a.jpg', blur: 16, dim: 0.55, filter: 'original', grain: 0 },
        parts: { 'context-menu': { colour: '#ff0000' } },
      }),
      { wallpaper: 'data:image/jpeg;base64,AAAA' },
    ).userCss;
    const at = (text: string) => photo.indexOf(text);
    expect(at('/* 7. Photo wallpaper')).toBeGreaterThan(-1);
    expect(at('/* 7b. Glass menus')).toBeGreaterThan(at('/* 7. Photo wallpaper'));
    expect(at('/* 7b. Glass menus')).toBeLessThan(at('/* 8. Part styles'));
    expect(at('/* 8. Part styles')).toBeGreaterThan(-1);
  });
});

describe('glass buttons in user.css (I-016, ADR-0022)', () => {
  const css = (overrides: Partial<Theme> = {}) => renderSpicetifyTheme(spotifyGreen(overrides)).userCss;
  const buttons = { glass: ['top-bar', 'player'], clarity: 0.45, blur: 14 } as const;

  it('regression: a design without the buttons setting, and one with nothing glass, render exactly as before', () => {
    expect(css({ buttons: { glass: [], clarity: 0.5, blur: 10 } })).toBe(css());
    expect(css()).not.toContain('Glass buttons');
  });

  it('adds one section, and nothing else in the file changes', () => {
    const glass = css({ buttons: { ...buttons, glass: [...buttons.glass] } });
    expect(glass).toContain('/* 7c. Glass buttons');
    const section = renderButtonCss(spotifyGreen().colours, { ...buttons, glass: [...buttons.glass] });
    expect(glass.replace(section, '')).toBe(css());
  });

  it('comes after the menus and the accent rules, so the glass wins over the solid colours', () => {
    const all = css({
      menus: { style: 'frosted', clarity: 0.45, blur: 14 },
      buttons: { ...buttons, glass: [...buttons.glass] },
    });
    expect(all.indexOf('7c. Glass buttons')).toBeGreaterThan(all.indexOf('7b. Glass menus'));
    expect(all.indexOf('7c. Glass buttons')).toBeGreaterThan(all.indexOf('control-button-playpause'));
  });
});

describe('a background gradient (ADR-0024)', () => {
  const gradient = { colours: ['#130f40', '#5b2a86', '#c724b1'], angle: 160, dim: 0.35 };
  const css = (change: Partial<Theme> = {}) => renderSpicetifyTheme(spotifyGreen(change)).userCss;

  it('paints the colours behind Spotify and makes the panels see-through', () => {
    const rules = renderTheme(spotifyGreen({ gradient }));
    expect(rules.block('body')).toContain('linear-gradient(160deg, #130f40, #5b2a86, #c724b1)');
    expect(rules.block('.Root__top-container')).toMatch(/background-color: rgba\(var\(--spice-rgb-sidebar\), 0\.\d+\)/);
    expect(rules.block('.Root__top-container')).not.toContain('backdrop-filter');
    // The same see-through panels as on a photo.
    const section = css({ gradient }).split('Background gradient (ADR-0024)')[1];
    expect(section).toContain('rgba(var(--spice-rgb-player)');
    expect(section).toContain('.Root__right-sidebar');
  });

  it('covers a bright gradient more than asked, so text stays readable', () => {
    const bright = { colours: ['#ffffff', '#ff7ee3'], angle: 0, dim: 0 };
    const dim = /--spice-rgb-sidebar\), ([0-9.]+)\)/.exec(css({ gradient: bright }))?.[1];
    expect(Number(dim)).toBeGreaterThan(0.3);
  });

  it('adds nothing when the design has none, and gives way to a photo wallpaper', () => {
    expect(css()).not.toContain('Background gradient');
    const wallpaper = {
      enabled: true,
      image: 'images/a.jpg',
      filter: 'original',
      blur: 16,
      dim: 0.55,
      grain: 0,
    } as const;
    const assets = { wallpaper: 'data:image/jpeg;base64,AAAA' };
    const both = renderSpicetifyTheme(spotifyGreen({ gradient, wallpaper }), assets).userCss;
    expect(both).toBe(renderSpicetifyTheme(spotifyGreen({ wallpaper }), assets).userCss);
  });
});

describe('renderSpicetifyTheme: menu items under the mouse', () => {
  it('every design paints the hovered menu item in its accent colour, with or without glass menus', () => {
    const plain = spotifyGreen();
    expect(renderSpicetifyTheme(plain).userCss).toContain(renderMenuHoverCss(plain.colours));
    const glass = { ...plain, menus: { style: 'tinted' as const, clarity: 0.35, blur: 0 } };
    const css = renderSpicetifyTheme(glass).userCss;
    expect(css.indexOf('/* 7e.')).toBeGreaterThan(css.indexOf('/* 7b.'));
  });
});
