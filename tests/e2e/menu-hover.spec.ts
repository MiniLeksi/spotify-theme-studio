// Menu items under the mouse in the accent colour (owner, 2026-12-24): our user.css in a real browser, against stand-ins for
// both kinds of menu item Spotify 1.3.14 draws. Its rules, names and marks are copied from the unpacked xpui, so the test
// proves ours win. [inferred] that the real menus behave like the stand-ins: the owner checks the real Spotify.
import { expect, test, type Page } from '@playwright/test';
import { labelTextOn } from '../../src/engine/menus';
import { renderSpicetifyTheme } from '../../src/engine/render';
import { ROLES } from '../../src/engine/roles';
import { schemeFromSeed } from '../../src/engine/scheme';
import { SCHEMA_VERSION, type Theme } from '../../src/engine/theme';

const colours = schemeFromSeed('#e0559b', 'dark').colours;
const rgbOf = (hex: string) => [1, 3, 5].map((i) => String(parseInt(hex.slice(i, i + 2), 16))).join(',');
const toRgb = (hex: string) => `rgb(${rgbOf(hex).split(',').join(', ')})`;
const theme = (menus?: Theme['menus']): Theme => ({
  schemaVersion: SCHEMA_VERSION,
  id: 'menu-hover',
  name: 'Menu hover',
  source: { kind: 'colour', seed: '#e0559b', fill: 'deep' },
  mode: 'dark',
  colours,
  parts: {},
  fonts: [],
  icons: {},
  adjustments: [],
  createdAt: '2026-12-24T00:00:00Z',
  updatedAt: '2026-12-24T00:00:00Z',
  ...(menus ? { menus } : {}),
});

const spiceVars = `:root{${ROLES.map((r) => `--spice-${r}:${colours[r]};--spice-rgb-${r}:${rgbOf(colours[r])};`).join('')}}`;
// Spotify's own rules for its two kinds of menu item, copied from the unpacked xpui of Spotify 1.3.14: the older button, and
// the newer row (data-encore-id="menuRow"), which marks itself with data-focused / data-open / data-disabled.
const spotifyRules = `
.main-contextMenu-menuItemButton{display:flex;padding:12px;color:var(--spice-text);background:transparent;border:0;width:240px}
.main-contextMenu-menuItemButton[aria-expanded=true]{background-color:rgba(var(--spice-rgb-text),0.10196078431372549)}
.main-contextMenu-menuItemButton:not([aria-checked=true]):focus,.main-contextMenu-menuItemButton:hover{color:var(--spice-text);background-color:rgba(var(--spice-rgb-text),0.10196078431372549);text-decoration:none}
.main-contextMenu-menuItemButton.f9ApJHkCAEwdjoVaC0YX:hover,.main-contextMenu-menuItemButton.f9ApJHkCAEwdjoVaC0YX:focus{background-color:unset;color:rgba(var(--spice-rgb-text),0.5019607843137255)}
.e-101111-list-row{--list-row-hover-bg:var(--spice-highlight-elevated);display:flex;padding:12px;width:240px;color:var(--spice-text)}
.e-101111-list-row--interactive:hover,.e-101111-list-row--interactive[data-hovered]{background-color:var(--list-row-hover-bg)}
.e-101111-menu-row[data-disabled]{opacity:.3;cursor:not-allowed}
.e-101111-menu-row[data-focused]{background-color:var(--list-row-hover-bg)}
.e-101111-menu-row[data-open]{background-color:var(--list-row-hover-bg)}
.e-101111-icon{fill:var(--encore-icon-fill,currentColor);height:16px;width:16px}
.shortcut{color:var(--spice-subtext)}
`;
const inside = (id: string) =>
  `<svg id="${id}-icon" data-encore-id="icon" class="e-101111-icon" style="--encore-icon-fill:var(--spice-subtext)" viewBox="0 0 16 16"><path d="M2 2h12v12H2z"/></svg><span id="${id}-label">Remove from Liked Songs</span><span id="${id}-shortcut" class="shortcut">L</span>`;
const old = (id: string, attributes = '', content = inside(id)) =>
  `<div role="menuitem" tabindex="-1" id="${id}" class="main-contextMenu-menuItemButton ${attributes.includes('disabled') ? 'f9ApJHkCAEwdjoVaC0YX' : ''}" ${attributes}>${content}</div>`;
const row = (id: string, attributes = '', content = inside(id)) =>
  `<div role="menuitem" tabindex="-1" id="${id}" data-encore-id="menuRow" class="e-101111-list-row e-101111-list-row--interactive e-101111-menu-row" ${attributes}>${content}</div>`;
const search = '<input value="Find a playlist">';
const page_ = `<body style="background:#111;margin:0"><div style="display:flex">
<div data-encore-id="menu" role="menu" style="padding:8px;background:var(--spice-main-elevated)">
${old('old')}${old('old-open', 'aria-expanded="true"')}${old('old-off', 'aria-disabled="true"')}${old('old-search', '', search)}</div>
<div data-encore-id="menu" role="menu" style="padding:8px;background:var(--spice-main-elevated)">
${row('row')}${row('row-open', 'data-open="true"')}${row('row-focused', 'data-focused="true"')}${row('row-off', 'data-disabled="true"')}${row('row-search', '', search)}</div>
</div></body>`;

async function load(page: Page, menus?: Theme['menus']) {
  const css = renderSpicetifyTheme(theme(menus)).userCss;
  await page.setContent(`<style>${spiceVars}${spotifyRules}${css}</style>${page_}`);
}
const style = (page: Page, id: string, what: 'backgroundColor' | 'color' | 'fill') =>
  page.locator(`#${id}`).evaluate((el, w) => getComputedStyle(el)[w], what);
const accent = toRgb(colours.button);
const readable = toRgb(labelTextOn(colours.button));

for (const [name, menus] of [
  ['plain', undefined],
  ['tinted', { style: 'tinted', clarity: 0.35, blur: 0 }],
] as const) {
  for (const [kind, id] of [
    ['older', 'old'],
    ['newer', 'row'],
  ] as const) {
    test(`${kind} ${name} menu: the item under the mouse turns the accent colour, everything in it readable`, async ({
      page,
    }) => {
      await load(page, menus);
      expect(await style(page, id, 'backgroundColor'), 'before').not.toBe(accent);
      await page.hover(`#${id}`);
      expect(await style(page, id, 'backgroundColor')).toBe(accent);
      expect(await style(page, `${id}-label`, 'color')).toBe(readable);
      expect(await style(page, `${id}-shortcut`, 'color')).toBe(readable);
      expect(await style(page, `${id}-icon`, 'fill')).toBe(readable);
      expect(await style(page, `${id}-open`, 'backgroundColor'), 'its sub-menu is open').toBe(accent);
      await page.screenshot({ path: `test-results/menu-hover-${kind}-${name}.png` });
    });

    test(`${kind} ${name} menu: greyed-out items and the playlist search box keep Spotify's look`, async ({ page }) => {
      await load(page, menus);
      for (const other of ['off', 'search']) {
        await page.hover(`#${id}-${other}`);
        expect(await style(page, `${id}-${other}`, 'backgroundColor'), other).not.toBe(accent);
      }
    });
  }
}

test('the item reached with the keyboard is lit too, in both kinds of menu', async ({ page }) => {
  await load(page);
  await page.focus('#old');
  expect(await style(page, 'old', 'backgroundColor')).toBe(accent);
  expect(await style(page, 'row-focused', 'backgroundColor')).toBe(accent);
});

test("the app's look-alike menu shows one item lit in the accent colour, with readable text", async ({ page }) => {
  await page.goto('/?start=menus');
  await expect(page.getByText('Spicetify 2.46.7')).toBeVisible();
  const item = page.locator('[data-testid="preview"] .sp-menu-hovered');
  await expect(item).toHaveText('Share');
  const [background, accent, text, label] = await item.evaluate((el) => {
    const preview = el.closest('[data-testid="preview"]') as HTMLElement;
    const probe = (value: string) => {
      const p = document.createElement('span');
      p.style.color = value;
      preview.append(p);
      const c = getComputedStyle(p).color;
      p.remove();
      return c;
    };
    return [
      getComputedStyle(el).backgroundColor,
      probe('var(--spice-button)'),
      getComputedStyle(el).color,
      probe('var(--spice-label-on-button)'),
    ];
  });
  expect(background).toBe(accent);
  expect(text).toBe(label);
});
