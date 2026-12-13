// Smoke test (I-002 U-08): the real built app starts, its page loads inside the window, and it shows its name.
import { $, browser, expect } from '@wdio/globals';

describe('Morphfy JS Atelier window', () => {
  it('opens with the title "Morphfy JS Atelier" and draws its heading', async () => {
    await expect(browser).toHaveTitle('Morphfy JS Atelier');
    // WebDriver reads text as drawn, and the Mixing-desk logo is drawn in capitals (I-002 U-06).
    await expect($('h1')).toHaveText('Morphfy JS Atelier', { ignoreCase: true });
  });

  it('says which version it is at the bottom (asked from Tauri itself)', async () => {
    const line = $('footer.strip-bottom').$('span*=Morphfy JS Atelier');
    await expect(line).toHaveText(expect.stringMatching(/^Morphfy JS Atelier \d+\.\d+\.\d+/));
  });
});
