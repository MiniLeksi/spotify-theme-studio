// @vitest-environment jsdom
// Budgets (testing.md §3, I-012 U-03): a PC with a lot on it stays quick. 250 saved designs, 400 Windows fonts and 150 starred fonts and
// colours (src/adapters/manyRecords.testkit.ts). Budgets are about 4x what this PC measured (5, 109 and 152 ms) so a slower machine passes and a real slowdown fails. Each timing is the median of a few whole screen draws; jsdom has no layout engine, so these
// guard the work the app itself does (parsing, sorting, building the lists), while tests/e2e/many-records.spec.ts checks the real layout.
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MANY, manyDesigns, manyFavourites, manyRecordsAdapters } from '../../src/adapters/manyRecords.testkit';
import { App } from '../../src/ui/App';
import { openScreen } from '../../src/ui/navigate.testkit';
import { readSaved } from '../../src/ui/myDesigns';
import { INSPECTOR_TEXT } from '../../src/ui/messages';
import { medianMs, perfMargin } from './budget';

afterEach(() => {
  cleanup();
  window.localStorage.clear();
});

/** Median of `runs` whole screen draws: `draw` renders and waits until the wanted thing is on screen. */
async function medianOfDraws(draw: () => Promise<void>, runs = 5): Promise<number> {
  const times: number[] = [];
  for (let i = 0; i < runs + 1; i++) {
    const start = performance.now();
    await draw();
    if (i > 0) times.push(performance.now() - start); // the first draw warms the code up
    cleanup();
  }
  times.sort((a, b) => a - b);
  return times[Math.floor(times.length / 2)] ?? Number.NaN;
}

describe('a PC with a lot on it', () => {
  it('reads and sorts 250 saved designs in 25 ms', () => {
    const stored = manyDesigns();
    const ms = medianMs(() => readSaved(stored), { warmup: 3, runs: 15 });
    expect(ms, `readSaved(251 files): median ${ms.toFixed(1)} ms`).toBeLessThan(25 * perfMargin());
  });

  it('draws My designs with 250 designs in 500 ms', async () => {
    // jsdom has no layout, so it is told what a window would see: the first few cards.
    let watched = 0;
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        constructor(private readonly seen: (entries: { isIntersecting: boolean }[]) => void) {}
        observe() {
          this.seen([{ isIntersecting: watched++ % 251 < 6 }]);
        }
        disconnect() {}
      },
    );
    const ms = await medianOfDraws(async () => {
      render(<App adapters={manyRecordsAdapters()} start="designs" />);
      await screen.findByRole('listitem', { name: 'Neon Arcade 1' });
    });
    expect(ms, `My designs, 251 files: median ${ms.toFixed(0)} ms`).toBeLessThan(500 * perfMargin());
    vi.unstubAllGlobals();
  });

  it('draws the This PC font list with 400 fonts and 150 stars in 600 ms', async () => {
    window.localStorage.setItem('theme-studio.favourites', JSON.stringify(manyFavourites()));
    const ms = await medianOfDraws(async () => {
      render(<App adapters={manyRecordsAdapters()} />);
      await screen.findByText('Spicetify 2.46.7');
      openScreen(INSPECTOR_TEXT.partEditor);
      fireEvent.click(screen.getByRole('radio', { name: 'Song titles' }));
      fireEvent.click(await screen.findByRole('radio', { name: 'This PC' }));
      await waitFor(() => {
        expect(screen.getByRole('list', { name: 'This PC' }).children.length).toBe(MANY.windowsFonts);
      });
    });
    expect(ms, `This PC fonts, 400 fonts: median ${ms.toFixed(0)} ms`).toBeLessThan(600 * perfMargin());
  });
});
