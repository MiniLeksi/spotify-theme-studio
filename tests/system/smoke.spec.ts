// Smoke test (I-002 U-08): the real built app starts, its page loads inside the window, and it shows its name.
import { $, browser, expect } from '@wdio/globals';

describe('Morphfy JS window', () => {
  it('opens with the title "Morphfy JS" and draws its heading', async () => {
    await expect(browser).toHaveTitle('Morphfy JS');
    // WebDriver reads text as drawn, and the Mixing-desk logo is drawn in capitals (I-002 U-06).
    await expect($('h1')).toHaveText('Morphfy JS', { ignoreCase: true });
  });
});
