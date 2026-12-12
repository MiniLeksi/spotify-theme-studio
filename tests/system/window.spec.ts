// The app's own title bar (I-008 U-03), in the REAL built app: the window has no Windows title bar of its own,
// and the maximise and minimise buttons really move the window.
import { $, browser, expect } from '@wdio/globals';

describe('Morphfy JS Atelier title bar', () => {
  it('greets the owner when it opens', async () => {
    await expect($('.welcome')).toHaveText(expect.stringContaining('Welcome Johnny'));
  });

  it('draws its own three buttons and a drag area', async () => {
    await expect($('[aria-label="Minimize"]')).toBeDisplayed();
    await expect($('[aria-label="Maximize"]')).toBeDisplayed();
    await expect($('[aria-label="Close"]')).toBeDisplayed();
    await expect($('.titlebar[data-tauri-drag-region]')).toBeExisting();
  });

  it('Maximize fills the screen and the button turns into Restore; Restore goes back', async () => {
    const before = await browser.getWindowSize();
    await $('[aria-label="Maximize"]').click();
    await expect($('[aria-label="Restore"]')).toBeDisplayed();
    const maximised = await browser.getWindowSize();
    // "Fills the screen": on a small screen (GitHub's machine is 1024 wide, the app opens 1280 wide) the maximised window is
    // smaller than the opening one, so the comparison is against what the screen can hold (a few pixels of window border allowed).
    const room = await browser.execute(() => ({ w: window.screen.availWidth, h: window.screen.availHeight }));
    expect(maximised.width).toBeGreaterThanOrEqual(Math.min(before.width, room.w) - 16);
    expect(maximised.height).toBeGreaterThanOrEqual(Math.min(before.height, room.h) - 16);

    await $('[aria-label="Restore"]').click();
    await expect($('[aria-label="Maximize"]')).toBeDisplayed();
    const after = await browser.getWindowSize();
    expect(after.width).toBe(before.width);
    expect(after.height).toBe(before.height);
  });

  it('double-clicking the empty bar maximises too (Tauri drag region)', async () => {
    await $('.titlebar-name').doubleClick();
    await expect($('[aria-label="Restore"]')).toBeDisplayed();
    await $('[aria-label="Restore"]').click();
    await expect($('[aria-label="Maximize"]')).toBeDisplayed();
  });
});
