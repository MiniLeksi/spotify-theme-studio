// Zoom in the REAL built app (I-010 U-01): the + button must zoom the webview so the page's CSS width shrinks,
// exactly like a browser. This only works while the capability `core:webview:allow-set-webview-zoom` is granted.
import { $, browser, expect } from '@wdio/globals';

const width = () => browser.execute(() => window.innerWidth);

describe('Theme Studio zoom', () => {
  it('regression: zoom in shrinks the page width and zoom reset restores it', async () => {
    const before = await width();
    await $('[aria-label="Zoom in"]').click();
    await $('[aria-label="Zoom in"]').click();
    await browser.waitUntil(async () => (await width()) < before * 0.9, {
      timeoutMsg: 'zooming in did not shrink window.innerWidth (is core:webview:allow-set-webview-zoom granted?)',
    });
    await $('[aria-label="Zoom out"]').click();
    await $('[aria-label="Zoom out"]').click();
    await browser.waitUntil(async () => Math.abs((await width()) - before) <= 2, {
      timeoutMsg: 'zooming back out did not restore the width',
    });
  });
});
