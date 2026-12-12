// Glass buttons (I-016) in a real browser: our user.css against stand-ins for Spotify's buttons. The Spotify rules are copied
// from the unpacked xpui's CSS (2026-12-12); the markup is what its interface code renders. [inferred] that the real elements
// match the stand-ins: the owner checks the real Spotify (I-016 U-02).
import { expect, test, type Page } from '@playwright/test';
import { renderSpicetifyTheme } from '../../src/engine/render';
import type { ButtonLook } from '../../src/engine/buttons';
import { ROLES } from '../../src/engine/roles';
import { schemeFromSeed } from '../../src/engine/scheme';
import { SCHEMA_VERSION, type Theme } from '../../src/engine/theme';

const colours = schemeFromSeed('#2e9d57', 'dark').colours;
const rgbOf = (hex: string) => [1, 3, 5].map((i) => String(parseInt(hex.slice(i, i + 2), 16))).join(',');
const theme = (buttons: ButtonLook | undefined): Theme => ({
  schemaVersion: SCHEMA_VERSION,
  id: 'glass-buttons',
  name: 'Glass buttons',
  source: { kind: 'colour', seed: '#2e9d57', fill: 'deep' },
  mode: 'dark',
  colours,
  parts: {},
  fonts: [],
  icons: {},
  adjustments: [],
  createdAt: '2026-12-12T00:00:00Z',
  updatedAt: '2026-12-12T00:00:00Z',
  ...(buttons ? { buttons } : {}),
});

const spiceVars = `:root{${ROLES.map((r) => `--spice-${r}:${colours[r]};--spice-rgb-${r}:${rgbOf(colours[r])};`).join('')}
--background-elevated-base:var(--spice-main-elevated);--background-base:var(--spice-main);--essential-base:#fff;}`;
const spotifyRules = `
.Root__globalNav .main-globalNav-navLink{background-color:var(--background-elevated-base);border-radius:50%;width:48px;height:48px}
.main-globalNav-searchInputContainer .main-topBar-searchBar{background:var(--background-elevated-base);border-radius:500px;height:48px}
.webE_oBiKCems7iUXKoY{border-radius:9999px;background-color:var(--background-elevated-base);border:0;height:35px}
.chip{background-color:var(--background-elevated-base);border:0;height:32px}
.chip[aria-checked=true]{background-color:#fff;color:#000}
.control{background:transparent;border:0;width:32px;height:32px}
.play{background:#fff;color:#000;border-radius:50%;width:32px;height:32px}
`;
const page_ = `<body style="background:linear-gradient(90deg,#ff00aa,#00ffaa);margin:0">
<div class="Root__globalNav">
  <a id="home" class="main-globalNav-navLink">⌂</a>
  <form class="main-globalNav-searchInputContainer"><input id="search" class="main-topBar-searchBar"></form>
</div>
<header class="main-yourLibraryX-header"><h1>Your Library</h1>
  <button id="create" type="button" class="webE_oBiKCems7iUXKoY">+ Create</button>
  <button id="expand" type="button" data-encore-id="buttonTertiary">⤢</button></header>
<div class="main-yourLibraryX-filterArea">
  <div id="chip" data-encore-id="chip" class="chip" role="presentation">Albums</div>
  <div id="chip-on" data-encore-id="chip" class="chip" role="presentation" aria-checked="true">Artists</div>
</div>
<footer class="Root__now-playing-bar">
  <button id="shuffle" data-testid="control-button-shuffle" class="control">⇄</button>
  <button id="play" data-testid="control-button-playpause" class="play"><span>▶</span></button>
</footer></body>`;

async function load(page: Page, buttons: ButtonLook | undefined) {
  const css = renderSpicetifyTheme(theme(buttons)).userCss;
  await page.setContent(`<style>${spiceVars}${spotifyRules}${css}</style>${page_}`);
}
const alphaOf = (page: Page, id: string) =>
  page.locator(`#${id}`).evaluate((el) => {
    const m = /rgba?\(([^)]+)\)/.exec(getComputedStyle(el).backgroundColor);
    const parts = (m?.[1] ?? '').split(',').map(Number);
    return parts.length === 4 ? (parts[3] as number) : 1;
  });
const blurOf = (page: Page, id: string) => page.locator(`#${id}`).evaluate((el) => getComputedStyle(el).backdropFilter);

test('all three groups glass: each button is see-through and blurred; the chosen filter and the expand button stay as they were', async ({
  page,
}) => {
  await load(page, { glass: ['top-bar', 'library', 'player'], clarity: 0.45, blur: 14 });
  for (const id of ['home', 'search', 'create', 'chip', 'shuffle', 'play']) {
    expect(await alphaOf(page, id), id).toBeLessThan(0.95);
    expect(await alphaOf(page, id), id).toBeGreaterThan(0);
    expect(await blurOf(page, id), id).toBe('blur(14px)');
  }
  // The chosen filter is glass too, in the accent colour (owner, 2026-12-12).
  expect(await blurOf(page, 'chip-on')).toBe('blur(14px)');
  const chosen = await page.locator('#chip-on').evaluate((el) => getComputedStyle(el).backgroundColor);
  expect(chosen).toContain(rgbOf(colours.button).replaceAll(',', ', '));
  expect(await blurOf(page, 'expand')).toBe('none');
  // The glass play button keeps a green (accent) fill, not Spotify's white.
  const play = await page.locator('#play').evaluate((el) => getComputedStyle(el).backgroundColor);
  expect(play).toContain(rgbOf(colours.button).replaceAll(',', ', '));
});

test('only the player group glass: the top bar and library stay solid', async ({ page }) => {
  await load(page, { glass: ['player'], clarity: 0.45, blur: 14 });
  expect(await alphaOf(page, 'play')).toBeLessThan(1);
  for (const id of ['home', 'search', 'create', 'chip']) expect(await blurOf(page, id), id).toBe('none');
});

test('no glass group: nothing changes', async ({ page }) => {
  await load(page, undefined);
  for (const id of ['home', 'search', 'create', 'chip', 'shuffle', 'play'])
    expect(await blurOf(page, id), id).toBe('none');
});
