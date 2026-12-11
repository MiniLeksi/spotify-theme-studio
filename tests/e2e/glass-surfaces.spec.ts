// Glass menus on every pop-up Spotify draws (I-013, owner feedback 2026-12-11): our user.css in a real browser, against
// stand-ins for each kind of surface. The Spotify rules are copied from the unpacked xpui (xpui-snapshot.css); the markup
// (data-encore-id, roles, ids) is what xpui-modules.js renders. [inferred] that the real elements match the stand-ins:
// the owner checks the real Spotify (I-013 U-03).
import { expect, test } from '@playwright/test';
import { renderSpicetifyTheme } from '../../src/engine/render';
import { ROLES } from '../../src/engine/roles';
import { schemeFromSeed } from '../../src/engine/scheme';
import { SCHEMA_VERSION, type Theme } from '../../src/engine/theme';

const colours = schemeFromSeed('#2e9d57', 'dark').colours;
const rgbOf = (hex: string) => [1, 3, 5].map((i) => String(parseInt(hex.slice(i, i + 2), 16))).join(',');
const theme = (menus: Theme['menus']): Theme => ({
  schemaVersion: SCHEMA_VERSION,
  id: 'glass-surfaces',
  name: 'Glass surfaces',
  source: { kind: 'colour', seed: '#2e9d57', fill: 'deep' },
  mode: 'dark',
  colours,
  parts: {},
  fonts: [],
  icons: {},
  adjustments: [],
  createdAt: '2026-12-11T00:00:00Z',
  updatedAt: '2026-12-11T00:00:00Z',
  ...(menus ? { menus } : {}),
});

const spiceVars = `:root{${ROLES.map((r) => `--spice-${r}:${colours[r]};--spice-rgb-${r}:${rgbOf(colours[r])};`).join('')}
--background-elevated-base:var(--spice-main-elevated);--background-elevated-highlight:var(--spice-highlight-elevated);}`;
const spotifyRules = `
.popover{background-color:var(--background-elevated-base);border-radius:8px;padding:8px}
.ATzSlFakPhgCcp6m2wgQ{background-color:var(--background-elevated-highlight);border-radius:8px;padding:8px}
.main-contextMenu-tippy{background-color:var(--spice-card);color:var(--spice-text);border-radius:4px;padding:4px 8px}
.menu{background-color:var(--background-elevated-base);padding:8px}
.dropdown-list{background-color:var(--background-elevated-base)}
`;
const page_ = `<body style="background:linear-gradient(90deg,#ff00aa,#00ffaa);margin:0">
<div id="menu" data-encore-id="menu" class="menu">Add to queue</div>
<div id="popover" data-encore-id="popover" class="popover">Find a playlist</div>
<div id="nested-pop" data-encore-id="popover" class="popover"><div id="nested-menu" data-encore-id="menu" class="menu" role="menu">Playlist</div></div>
<div id="search-dropdown" role="listbox"><div id="search-box" class="ATzSlFakPhgCcp6m2wgQ">Recent searches</div></div>
<div id="dropdown" data-encore-id="dropdownList" class="dropdown-list">Sort by</div>
<div id="tooltip" class="main-contextMenu-tippy">Hover hint</div>
</body>`;

async function load(page: import('@playwright/test').Page, menus: Theme['menus']) {
  const css = renderSpicetifyTheme(theme(menus)).userCss;
  await page.setContent(`<style>${spiceVars}${spotifyRules}${css}</style>${page_}`);
}
const alphaOf = (page: import('@playwright/test').Page, id: string) =>
  page.locator(`#${id}`).evaluate((el) => {
    const m = /rgba?\(([^)]+)\)/.exec(getComputedStyle(el).backgroundColor);
    const parts = (m?.[1] ?? '').split(',').map(Number);
    return parts.length === 4 ? (parts[3] as number) : 1;
  });
const blurOf = (page: import('@playwright/test').Page, id: string) =>
  page.locator(`#${id}`).evaluate((el) => getComputedStyle(el).backdropFilter);

test('Frosted: every kind of pop-up becomes see-through with the blur; tooltips stay solid; no double layer', async ({
  page,
}) => {
  await load(page, { style: 'frosted', clarity: 0.5, blur: 12 });
  for (const id of ['menu', 'popover', 'search-box', 'dropdown']) {
    expect(await alphaOf(page, id), `${id} see-through`).toBeLessThan(0.9);
    expect(await blurOf(page, id), `${id} blur`).toBe('blur(12px)');
  }
  // The menu inside a pop-up is clear (the pop-up is the glass), and the outer pop-up is glass.
  expect(await alphaOf(page, 'nested-pop')).toBeLessThan(0.9);
  expect(await alphaOf(page, 'nested-menu')).toBe(0);
  expect(await blurOf(page, 'nested-menu')).toBe('none');
  // regression: the tooltip box keeps its solid card colour.
  expect(await alphaOf(page, 'tooltip')).toBe(1);
  await page.screenshot({ path: 'test-results/glass-surfaces-frosted.png' });
});

test('Tinted: every kind of pop-up is see-through and washed with the accent colour; Normal changes nothing', async ({
  page,
}) => {
  await load(page, { style: 'tinted', clarity: 0.4, blur: 0 });
  for (const id of ['menu', 'popover', 'search-box', 'dropdown']) {
    expect(await alphaOf(page, id), `${id} see-through`).toBeLessThan(0.9);
    expect(await page.locator(`#${id}`).evaluate((el) => getComputedStyle(el).backgroundImage), `${id} tint`).toContain(
      'linear-gradient',
    );
  }
  await load(page, undefined);
  for (const id of ['menu', 'popover', 'search-box', 'dropdown', 'tooltip'])
    expect(await alphaOf(page, id), `${id} solid`).toBe(1);
});
