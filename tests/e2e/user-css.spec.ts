// Our user.css in a real browser, against stand-ins for the Spotify 1.3.13.2972 parts the owner found unthemed at the
// M1 check (2026-12-11). The Spotify rules below are copied from the unpacked xpui (xpui-snapshot.css, xpui-modules.js);
// the colours come from the engine exactly as Spicetify gets them (colour names as --spice-<role>).
import { expect, test } from '@playwright/test';
import { labelOn } from '../../src/engine/contrast';
import { renderSpicetifyTheme } from '../../src/engine/render';
import { ROLES } from '../../src/engine/roles';
import { schemeFromSeed } from '../../src/engine/scheme';
import { SCHEMA_VERSION, type Theme } from '../../src/engine/theme';

const colours = schemeFromSeed('#8f30cf', 'dark').colours;
const theme: Theme = {
  schemaVersion: SCHEMA_VERSION,
  id: 'one-colour-8f30cf-da00',
  name: 'M1 check',
  source: { kind: 'colour', seed: '#8f30cf', fill: 'deep' },
  mode: 'dark',
  colours,
  parts: {},
  fonts: [],
  icons: {},
  adjustments: [],
  createdAt: '2026-12-11T01:30:00Z',
  updatedAt: '2026-12-11T01:30:00Z',
};

const rgb = (hex: string) => `rgb(${[1, 3, 5].map((i) => String(parseInt(hex.slice(i, i + 2), 16))).join(', ')})`;

// What Spicetify puts in colors.css, then Spotify's own rules, then our user.css (Spicetify injects it last).
const spiceVars = `:root{${ROLES.map((r) => `--spice-${r}:${colours[r]};`).join('')}}`;
const spotifyRules = `
.encore-dark-theme .encore-inverted-light-set{--background-base:#fff;--background-highlight:#f0f0f0;--text-base:#000;--essential-base:#000}
.play{background-color:var(--background-base);color:var(--essential-base);width:32px;height:32px}
.Ii0P5lvVrAzHgsutQTVz{background-color:var(--lyrics-color-background);height:40px}
.line{color:var(--lyrics-color-active)}`;

test.beforeEach(async ({ page }) => {
  const { userCss } = renderSpicetifyTheme(theme);
  await page.setContent(`<!doctype html><html><head>
    <style>${spiceVars}</style><style>${spotifyRules}</style><style>${userCss}</style></head>
    <body class="encore-dark-theme">
      <div class="Root__now-playing-bar">
        <button data-testid="control-button-playpause" class="encore-inverted-light-set"><span class="play encore-inverted-light-set">▶</span></button>
      </div>
      <div class="wYWhVPZoG93lR7ogMIug" style="--lyrics-color-active:#ffffff;--lyrics-color-background:#7a1f1f;--lyrics-color-inactive:#f5a0a0">
        <div class="Ii0P5lvVrAzHgsutQTVz"></div><p class="line">A lyric line</p>
      </div>
    </body></html>`);
});

test('regression: the lyrics background follows the theme, not the colours Spotify sets inline', async ({ page }) => {
  await expect(page.locator('.Ii0P5lvVrAzHgsutQTVz')).toHaveCSS('background-color', rgb(colours.main));
  await expect(page.locator('.line')).toHaveCSS('color', rgb(colours.text));
});

test('regression: the player bar play button wears the accent, with a readable icon', async ({ page }) => {
  await expect(page.locator('.play')).toHaveCSS('background-color', rgb(colours.button));
  await expect(page.locator('.play')).toHaveCSS('color', rgb(labelOn(colours.button)));
});

// The Now Playing panel on a photo wallpaper (owner, 2026-12-12: "this stays the same always"). The stand-ins copy
// Spotify's structure and rules: the panel root and its cards (xpui-snapshot.css), the sticky header whose scroll
// animation fills with --background-base, and the black ring around the panel.
test.describe('the Now Playing panel on a photo', () => {
  const rgbParts = (hex: string) => [1, 3, 5].map((i) => String(parseInt(hex.slice(i, i + 2), 16))).join(',');
  const rgba = (hex: string, alpha: number) => `rgba(${rgbParts(hex).split(',').join(', ')}, ${String(alpha)})`;
  const clear = 'rgba(0, 0, 0, 0)';
  const panelRules = `
.npv{--section-background-base:var(--background-elevated-base);background-color:var(--background-base);position:relative;height:200px}
.npv:after{content:"";position:absolute;inset:0;box-shadow:0 0 0 8px #000}
.aside{background-color:var(--background-base)}
.main-nowPlayingView-section{background-color:var(--section-background-base)}
.main-nowPlayingView-headerContainerV2{background-color:var(--background-base)}`;

  test.beforeEach(async ({ page }) => {
    const photo: Theme = {
      ...theme,
      wallpaper: {
        enabled: true,
        image: 'images/ab12.jpg',
        filter: 'original',
        blur: 16,
        dim: 0.55,
        grain: 0,
      },
    };
    const { userCss } = renderSpicetifyTheme(photo, { wallpaper: 'data:image/jpeg;base64,AAAA' });
    const rgbVars = `:root{${ROLES.map((r) => `--spice-rgb-${r}:${rgbParts(colours[r])};`).join('')}}`;
    await page.setContent(`<!doctype html><html><head>
      <style>${spiceVars}${rgbVars}</style><style>${panelRules}</style><style>${userCss}</style></head>
      <body class="encore-dark-theme">
        <div class="Root__right-sidebar">
          <aside class="aside encore-base-set">
            <div class="npv" data-npv-root="true">
              <div class="main-nowPlayingView-headerContainerV2">Song</div>
              <div class="main-nowPlayingView-section">Credits</div>
            </div>
          </aside>
        </div>
      </body></html>`);
  });

  test('regression: the panel is one see-through layer, like the other panels', async ({ page }) => {
    await expect(page.locator('.Root__right-sidebar')).toHaveCSS('background-color', rgba(colours.main, 0.35));
    await expect(page.locator('.aside')).toHaveCSS('background-color', clear);
    await expect(page.locator('.npv')).toHaveCSS('background-color', clear);
  });

  test('regression: its cards are see-through, its black ring is gone, its scrolling header stays readable', async ({
    page,
  }) => {
    await expect(page.locator('.main-nowPlayingView-section')).toHaveCSS(
      'background-color',
      rgba(colours.highlight, 0.45),
    );
    expect(await page.locator('.npv').evaluate((el) => getComputedStyle(el, '::after').boxShadow)).toBe('none');
    await expect(page.locator('.main-nowPlayingView-headerContainerV2')).toHaveCSS(
      'background-color',
      rgba(colours.main, 0.85),
    );
  });
});
