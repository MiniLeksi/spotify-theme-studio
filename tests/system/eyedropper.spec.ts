// The eyedropper in the REAL built app: the button in every colour picker that takes a colour off the screen. Windows'
// web engine draws it, so only the built app can show whether it works (WebView2 158 broke it, seen 2026-12-13).
import { $, browser, expect } from '@wdio/globals';

type Probe = Window & { eyedropperEnded?: string; eyedropperStop?: AbortController };

describe('Morphfy JS Atelier eyedropper', () => {
  it('regression: the eyedropper stays open and waits for a colour instead of giving up at once', async () => {
    // A button of the test's own: the web engine only opens the eyedropper after a real click.
    await browser.execute(() => {
      const probe = window as Probe;
      const button = document.createElement('button');
      button.id = 'eyedropper-probe';
      button.textContent = 'eyedropper probe';
      button.style.cssText = 'position:fixed;left:50%;top:50%;z-index:2147483647;padding:12px';
      button.addEventListener('click', () => {
        probe.eyedropperStop = new AbortController();
        const EyeDropper = (window as unknown as { EyeDropper: new () => { open(o: object): Promise<unknown> } })
          .EyeDropper;
        new EyeDropper().open({ signal: probe.eyedropperStop.signal }).then(
          () => (probe.eyedropperEnded = 'picked'),
          (error: unknown) => (probe.eyedropperEnded = String(error)),
        );
      });
      document.body.append(button);
    });

    await $('#eyedropper-probe').click();
    await browser.pause(1500);
    const ended = await browser.execute(() => (window as Probe).eyedropperEnded ?? 'still waiting');

    // Close it again before judging, so a failure never leaves the magnifier on the screen.
    await browser.execute(() => {
      (window as Probe).eyedropperStop?.abort();
      document.getElementById('eyedropper-probe')?.remove();
    });
    expect(ended).toBe('still waiting');
  });
});
