// Smoke test (I-002 U-08): the real built app starts, its page loads inside the window, and it shows its name.
import { $, browser, expect } from '@wdio/globals';

describe('Theme Studio window', () => {
  it('opens with the title "Theme Studio" and draws its heading', async () => {
    await expect(browser).toHaveTitle('Theme Studio');
    await expect($('h1')).toHaveText('Theme Studio');
  });
});
