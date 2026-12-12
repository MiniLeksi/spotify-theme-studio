// Updating Morphfy JS Atelier in the REAL built app (I-011 U-02, ADR-0020): the app asks a local fake "GitHub" (the address comes
// from THEME_STUDIO_UPDATE_URL, set in wdio.conf.ts) whether a newer version exists. A newer version shows the banner; a click
// downloads it, and because the fake's file is not signed with the app's key, the real signature check must REFUSE it:
// the owner sees a plain message, the app keeps running, and nothing was installed. (A genuine signed update is proven by the
// release pipeline itself, docs/how-to/release-and-update.md.)
import { createServer, type Server } from 'node:http';
import { $, browser } from '@wdio/globals';
import { UPDATE_PORT } from './harness';

let server: Server | undefined;
let version = '99.0.0';
let downloads = 0;

const BANNER = 'A new version of Morphfy JS Atelier is ready.';

before(async () => {
  server = createServer((request, response) => {
    if (request.url?.startsWith('/latest.json')) {
      response.setHeader('content-type', 'application/json');
      response.end(
        JSON.stringify({
          version,
          notes: 'test',
          pub_date: '2026-12-11T00:00:00Z',
          platforms: {
            'windows-x86_64': {
              // Not made with the app's signing key: the app must refuse it.
              signature: 'dW50cnVzdGVkIGNvbW1lbnQ6IG5vdCBhIHJlYWwgc2lnbmF0dXJlCg==',
              url: `http://127.0.0.1:${String(UPDATE_PORT)}/Theme-Studio-setup.exe`,
            },
          },
        }),
      );
    } else {
      downloads += 1;
      response.end('MZ this is not a real installer');
    }
  });
  await new Promise<void>((resolve) => server?.listen(UPDATE_PORT, '127.0.0.1', resolve));
});

after(async () => {
  await new Promise<void>((resolve) => {
    if (server)
      server.close(() => {
        resolve();
      });
    else resolve();
  });
});

const bodyText = () => browser.execute(() => document.body.innerText);

describe('Morphfy JS Atelier updates itself (real app)', () => {
  it('a published newer version shows the banner on start, and the Update now click is refused when the file is not signed', async () => {
    version = '99.0.0';
    await browser.refresh(); // the check runs when the page starts
    await browser.waitUntil(async () => (await bodyText()).includes(BANNER), {
      timeoutMsg: 'the banner for a newer version did not appear',
    });
    expect(await bodyText()).toContain('Update now');
    await $('button=Update now').click();
    await browser.waitUntil(async () => (await bodyText()).includes('The new version couldn’t be installed.'), {
      timeoutMsg: 'a refused update did not show the friendly message',
    });
    // Plain words only, the app still works, and the unsigned file never ran.
    const text = await bodyText();
    expect(text).toContain('Your current version still works.');
    expect(text).not.toMatch(/minisign|signature|base64|0x[0-9a-f]+/i);
    expect(downloads).toBeLessThanOrEqual(1);
    expect(await $('button=Update now').isExisting()).toBe(true);
  });

  it('no banner when the published version is not newer', async () => {
    version = '0.0.1';
    await browser.refresh();
    await browser.waitUntil(async () => (await bodyText()).includes('Spicetify'), { timeout: 15_000 });
    await browser.pause(1500); // give the check time to answer
    expect(await bodyText()).not.toContain(BANNER);
  });
});
