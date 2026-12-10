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
