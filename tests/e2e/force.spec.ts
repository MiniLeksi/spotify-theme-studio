// The "force" option in a real browser (ADR-0019): stand-ins for the two ways Spotify's own CSS beats an ordinary part rule.
import { expect, test } from '@playwright/test';
import { renderSpicetifyTheme } from '../../src/engine/render';
import { schemeFromSeed } from '../../src/engine/scheme';
import { SCHEMA_VERSION, type Theme } from '../../src/engine/theme';

const font = { id: 'serif-win', family: 'Georgia', source: 'windows' as const, weights: [400, 700] };
const theme = (parts: Theme['parts']): Theme => ({
  schemaVersion: SCHEMA_VERSION,
  id: 'force-check-0000',
  name: 'Force check',
  source: { kind: 'colour', seed: '#8f30cf', fill: 'deep' },
  mode: 'dark',
  colours: schemeFromSeed('#8f30cf', 'dark').colours,
  parts,
  fonts: [font],
  icons: {},
  adjustments: [],
  createdAt: '2026-12-11T00:00:00Z',
  updatedAt: '2026-12-11T00:00:00Z',
});

// Spotify's own rules (class-only, as its CSS modules are) are more specific than our class selector and also !important; the pop-up sits outside Root__top-container.
const spotify = `
body .Root__top-container .deep .row .title.t2.t3.t4 { font-family: "Courier New" !important; }
.popup.pop2.pop3 { font-family: "Courier New" !important; }`;
const page_html = (
  css: string,
) => `<!doctype html><html><head><style>${spotify}</style><style>${css}</style></head><body>
  <div class="Root__top-container"><div class="deep"><div class="row"><span class="title t2 t3 t4 main-trackList-rowMainContentTitle">Title</span></div></div></div>
  <div class="popup pop2 pop3">A pop-up outside the main container</div></body></html>`;

const family = (page: import('@playwright/test').Page, selector: string) =>
  page.locator(selector).evaluate((el) => getComputedStyle(el).fontFamily);

test('without force, Spotify’s more specific rule wins (the problem the owner saw)', async ({ page }) => {
  const css = renderSpicetifyTheme(
    theme({ everything: { font: 'serif-win' }, 'song-titles': { font: 'serif-win' } }),
  ).userCss;
  await page.setContent(page_html(css));
  expect(await family(page, '.title')).toMatch(/Courier/);
  expect(await family(page, '.popup')).toMatch(/Courier/);
});

test('with force, the song title and the pop-up outside the main container both take the chosen font', async ({
  page,
}) => {
  const css = renderSpicetifyTheme(
    theme({ everything: { font: 'serif-win', force: true }, 'song-titles': { font: 'serif-win', force: true } }),
  ).userCss;
  await page.setContent(page_html(css));
  expect(await family(page, '.title')).toMatch(/Georgia/);
  expect(await family(page, '.popup')).toMatch(/Georgia/);
});
