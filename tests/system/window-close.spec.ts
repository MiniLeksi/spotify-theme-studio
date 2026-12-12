// The Close button of the app's own title bar really closes the window (its own spec file = its own app run).
import { $, browser } from '@wdio/globals';

describe('Morphfy JS Atelier close button', () => {
  it('closes the window: the app is gone afterwards', async () => {
    await $('[aria-label="Close"]').click();
    // The window is gone, so the driver can no longer reach a page.
    let reachable = true;
    try {
      await browser.pause(1500);
      await browser.getTitle();
    } catch {
      reachable = false;
    }
    if (reachable) throw new Error('the window was still there after pressing Close');
  });
});
