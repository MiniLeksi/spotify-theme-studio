// Our user.css in a real browser, against stand-ins for the Spotify 1.3.13.2972 parts the owner found unthemed at the
// M1 check (2026-12-11). The Spotify rules below are copied from the unpacked xpui (xpui-snapshot.css, xpui-modules.js);
// the colours come from the engine exactly as Spicetify gets them (colour names as --spice-<role>).
import { expect, test, type Page } from '@playwright/test';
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

// Glass buttons on the library (owner, 2026-12-12: "the playlist album etc buttons are not included", and "Your Library
// is weirdly moving out of screen + it does not fit into its bubble"). Structure as Spotify 1.3.13 builds it
// (xpui-routes-your-library-x.js, xpui-modules.js): the pills are data-encore-id="chip", in an older form that paints a
// span inside and a newer one that paints itself; "Your Library" is a plain button that slides on hover.
test.describe('glass buttons on the library', () => {
  const chipRules = `
.e-101111-legacy-chip__inner,.e-101111-chip{background-color:rgb(40, 40, 40)}
.title{background:transparent;border:0}`;

  test.beforeEach(async ({ page }) => {
    const { userCss } = renderSpicetifyTheme({ ...theme, buttons: { glass: ['library'], clarity: 0.45, blur: 14 } });
    const rgbParts = (hex: string) => [1, 3, 5].map((i) => String(parseInt(hex.slice(i, i + 2), 16))).join(',');
    const rgbVars = `:root{${ROLES.map((r) => `--spice-rgb-${r}:${rgbParts(colours[r])};`).join('')}}`;
    const pill = (id: string, checked: boolean) =>
      `<div id="${id}" class="e-101111-legacy-chip" data-encore-id="chip" role="presentation" aria-checked="${String(checked)}">
         <span class="e-101111-legacy-chip__inner">${id}</span></div>`;
    await page.setContent(`<!doctype html><html><head>
      <style>${spiceVars}${rgbVars}</style><style>${chipRules}</style><style>${userCss}</style></head>
      <body class="encore-dark-theme">
        <header class="main-yourLibraryX-header"><div class="main-yourLibraryX-headerContent">
          <div class="main-yourLibraryX-collapseButton"><button id="title" class="title" type="button">Your Library</button></div>
          <div><button id="create" type="button">Create</button></div>
        </div></header>
        <div class="main-yourLibraryX-filterArea"><div role="listbox">
          ${pill('playlists', false)}${pill('chosen', true)}
          <div id="newer" class="e-101111-chip" data-encore-id="chip" role="presentation">Albums</div>
        </div></div>
      </body></html>`);
  });

  test('regression: the Playlists and Albums pills are glass, in both forms', async ({ page }) => {
    await expect(page.locator('#playlists > span')).toHaveCSS('backdrop-filter', 'blur(14px)');
    await expect(page.locator('#newer')).toHaveCSS('backdrop-filter', 'blur(14px)');
  });

  test('regression: "+ Create" is glass, but the Your Library title gets no bubble', async ({ page }) => {
    await expect(page.locator('#create')).toHaveCSS('backdrop-filter', 'blur(14px)');
    await expect(page.locator('#title')).toHaveCSS('backdrop-filter', 'none');
    await expect(page.locator('#title')).toHaveCSS('box-shadow', 'none');
  });
});

// The small text under a playlist title (owner, 2026-12-12: "everywhere its diff"). Spotify takes a colour from each
// cover and sets it inline (9730.js): on the description's wrapper, which has no class, and on the meta line beside it.
test('regression: the text under a playlist title follows the design, not the cover art', async ({ page }) => {
  const { userCss } = renderSpicetifyTheme(theme);
  const spotify = '.sub{color:var(--text-subdued)} .link{color:var(--text-bright-accent)}';
  await page.setContent(`<!doctype html><html><head>
    <style>${spiceVars}</style><style>${spotify}</style><style>${userCss}</style></head>
    <body class="encore-dark-theme">
      <div style="--text-subdued:#8ab4f8;--text-bright-accent:#8ab4f8">
        <p class="sub" id="description">and love wants us dead</p><a class="link" id="link">a link</a>
      </div>
      <div class="main-entityHeader-metaData" style="--text-subdued:#f1a2bc"><span class="sub" id="meta">53 songs</span></div>
      <section style="--text-subdued:#123456"><span class="sub" id="other">a card with its own colours</span></section>
    </body></html>`);
  await expect(page.locator('#description')).toHaveCSS('color', rgb(colours.subtext));
  await expect(page.locator('#link')).toHaveCSS('color', rgb(colours.button));
  await expect(page.locator('#meta')).toHaveCSS('color', rgb(colours.subtext));
  // Only the header: cards that bring their own background keep their own text colour.
  await expect(page.locator('#other')).toHaveCSS('color', 'rgb(18, 52, 86)');
});

// A chosen filter pill (owner, 2026-12-12: "when selected its not showing glass or color, it stays the original").
// Spotify makes it white with its inverted colour set; the older form paints the span inside, the newer the pill itself.
test.describe('a chosen filter pill', () => {
  const spotify = `
.encore-inverted-light-set{--background-base:#fff;--text-base:#000}
.e-101111-legacy-chip__inner,.e-101111-chip,.e-101111-chip-clear{background-color:rgb(40,40,40);color:var(--text-base)}
.e-101111-legacy-chip__inner--selected,.e-101111-chip[aria-checked=true]{background-color:var(--background-base)}`;
  const rgbParts = (hex: string) => [1, 3, 5].map((i) => String(parseInt(hex.slice(i, i + 2), 16))).join(', ');
  const chips = (buttons?: Theme['buttons']) => {
    const { userCss } = renderSpicetifyTheme(buttons ? { ...theme, buttons } : theme);
    const rgbVars = `:root{${ROLES.map((r) => `--spice-rgb-${r}:${rgbParts(colours[r])};`).join('')}}`;
    return `<!doctype html><html><head>
      <style>${spiceVars}${rgbVars}</style><style>${spotify}</style><style>${userCss}</style></head>
      <body class="encore-dark-theme">
        <div class="main-yourLibraryX-filterArea"><div role="listbox">
          <button id="clear" class="e-101111-chip-clear" data-encore-id="chipClear">x</button>
          <div class="e-101111-legacy-chip" data-encore-id="chip" role="presentation" aria-checked="true">
            <span id="older" class="e-101111-legacy-chip__inner e-101111-legacy-chip__inner--selected encore-inverted-light-set"><span id="older-word">Playlists</span></span></div>
          <div id="newer" class="e-101111-chip encore-inverted-light-set" data-encore-id="chip" aria-checked="true">By you</div>
        </div></div>
      </body></html>`;
  };

  test('regression: it wears the design accent, not Spotify white, with a readable word', async ({ page }) => {
    await page.setContent(chips());
    for (const id of ['#older', '#newer']) {
      await expect(page.locator(id)).toHaveCSS('background-color', rgb(colours.button));
      await expect(page.locator(id)).toHaveCSS('color', rgb(labelOn(colours.button)));
    }
    await expect(page.locator('#older-word')).toHaveCSS('color', rgb(labelOn(colours.button)));
  });

  test('regression: with glass buttons it is accent glass, and the clear button is glass too', async ({ page }) => {
    await page.setContent(chips({ glass: ['library'], clarity: 0.45, blur: 14 }));
    for (const id of ['#older', '#newer']) {
      await expect(page.locator(id)).toHaveCSS('background-color', `rgba(${rgbParts(colours.button)}, 0.7)`);
      await expect(page.locator(id)).toHaveCSS('backdrop-filter', 'blur(14px)');
    }
    await expect(page.locator('#clear')).toHaveCSS('backdrop-filter', 'blur(14px)');
  });
});

// Artist pages (owner, 2026-12-12: "when scrolling down the color seems to bug"). Spotify puts two layers in the cover's
// colour behind the page (1942.js): one over the whole view at the top, and one that fades in over the header picture as
// you scroll. They are meant to be hidden behind a solid page; on a photo the page is see-through.
test.describe('the colour layers behind an artist page', () => {
  const cover = 'rgb(90, 30, 20)';
  const spotify = `
.fade::after{content:"";display:block;height:10px;background-color:#121212;background-image:linear-gradient(var(--background-base),var(--background-base))}`;
  const artist = (design: Theme, assets?: Parameters<typeof renderSpicetifyTheme>[1]) => {
    const { userCss } = renderSpicetifyTheme(design, assets);
    return `<!doctype html><html><head>
      <style>${spiceVars}</style><style>${spotify}</style><style>${userCss}</style></head>
      <body class="encore-dark-theme">
        <div data-testid="overscroll-background" id="overscroll" style="background-color:${cover}"></div>
        <div id="header">
          <div data-testid="background-image"></div>
          <div id="fade" class="fade" style="--background-base:${cover}"></div>
        </div>
      </body></html>`;
  };
  const after = (page: Page) =>
    page.locator('#fade').evaluate((el) => {
      const style = getComputedStyle(el, '::after');
      return { colour: style.backgroundColor, image: style.backgroundImage };
    });

  test('regression: without a photo both use the design colour, not the cover colour', async ({ page }) => {
    await page.setContent(artist(theme));
    await expect(page.locator('#overscroll')).toHaveCSS('background-color', rgb(colours.main));
    expect(await after(page)).toEqual({ colour: rgb(colours.main), image: 'none' });
  });

  test('regression: on a photo neither paints, and the header picture fades away as you scroll', async ({ page }) => {
    const photo: Theme = {
      ...theme,
      wallpaper: { enabled: true, image: 'images/ab12.jpg', filter: 'original', blur: 16, dim: 0.55, grain: 0 },
    };
    await page.setContent(artist(photo, { wallpaper: 'data:image/jpeg;base64,AAAA' }));
    await expect(page.locator('#overscroll')).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    expect(await after(page)).toEqual({ colour: 'rgba(0, 0, 0, 0)', image: 'none' });
    // Spotify writes how far you have scrolled into --scroll on the header's box.
    const header = page.locator('#header');
    for (const [scrolled, opacity] of [
      ['0', '1'],
      ['0.1', '0.5'],
      ['0.3', '0'],
    ] as const) {
      await header.evaluate((el, value) => {
        (el as HTMLElement).style.setProperty('--scroll', value);
      }, scrolled);
      await expect(header).toHaveCSS('opacity', opacity);
    }
  });
});
