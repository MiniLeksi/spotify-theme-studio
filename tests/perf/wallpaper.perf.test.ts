// Budgets (docs/reference/testing.md §3): rendering a theme with a photo wallpaper < 30 ms with user.css < 1.5 MB, and
// the C6 check + fix < 5 ms in its worst case (six photo colours, Faded's two vignette variants, grain's two extremes,
// darkening stepped all the way to 90 %), so the wallpaper sliders can re-check on every move.
import { describe, expect, it } from 'vitest';
import { renderSpicetifyTheme } from '../../src/engine/render';
import { schemeFromSeed } from '../../src/engine/scheme';
import type { Theme } from '../../src/engine/theme';
import { enforceWallpaperReadability, WALLPAPER_DEFAULTS } from '../../src/engine/wallpaper';
import { expectWithinBudget } from './budget';

const colours = schemeFromSeed('#7b2cbf', 'dark').colours;
// A 1.4 MB base64 picture, the size limit the UI keeps photos under (I-004 U-04).
const picture = `data:image/jpeg;base64,${'A'.repeat(1_400_000)}`;
const theme: Theme = {
  schemaVersion: 1,
  id: 'wallpaper-perf-0000',
  name: 'Wallpaper perf',
  source: { kind: 'photo', image: 'images/ab12.jpg', accentIndex: 0 },
  mode: 'dark',
  colours,
  wallpaper: { enabled: true, image: 'images/ab12.jpg', blur: 16, dim: 0.55, filter: 'faded', grain: 0.5 },
  parts: {},
  fonts: [],
  icons: {},
  adjustments: [],
  createdAt: '2026-12-10T12:00:00Z',
  updatedAt: '2026-12-10T12:00:00Z',
};

describe('wallpaper budget', () => {
  it('renders a theme with a 1.4 MB photo in under 30 ms, and the file stays under 1.5 MB', () => {
    expectWithinBudget(
      'renderSpicetifyTheme with wallpaper',
      () => renderSpicetifyTheme(theme, { wallpaper: picture }),
      30,
    );
    expect(renderSpicetifyTheme(theme, { wallpaper: picture }).userCss.length).toBeLessThan(1_500_000);
  });

  it('checks and fixes wallpaper readability in under 5 ms (worst case)', () => {
    const photo = ['#ffffff', '#f0f0f0', '#e0e0ff', '#ffe0e0', '#e0ffe0', '#d0d0d0'];
    const look = { ...WALLPAPER_DEFAULTS, dim: 0, filter: 'faded' as const, grain: 1 };
    expectWithinBudget(
      'enforceWallpaperReadability worst case',
      () => enforceWallpaperReadability(colours, 'dark', look, photo),
      5,
    );
  });
});
