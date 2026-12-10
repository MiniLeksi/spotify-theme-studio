import { describe, expect, it } from 'vitest';
import { render as renderTheme } from './render.testkit';
import { renderSpicetifyTheme } from './render';
import { schemeFromSeed } from './scheme';
import type { Theme } from './theme';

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
