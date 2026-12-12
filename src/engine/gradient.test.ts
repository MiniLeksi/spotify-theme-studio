import { describe, expect, it } from 'vitest';
import { gradientCss, gradientSamples, readableDim, type Gradient } from './gradient';
import { schemeFromSeed } from './scheme';
import { checkWallpaperReadability } from './wallpaper';

const look = (dim: number) => ({ blur: 0, dim, filter: 'original' as const, grain: 0 });
const failuresAt = (mode: 'dark' | 'light', gradient: Gradient, dim: number) =>
  checkWallpaperReadability(schemeFromSeed('#8f30cf', mode).colours, look(dim), gradientSamples(gradient.colours));

describe('gradientCss', () => {
  it('writes the colours in order with the direction', () => {
    expect(gradientCss(['#130f40', '#5b2a86', '#c724b1'], 160)).toBe(
      'linear-gradient(160deg, #130f40, #5b2a86, #c724b1)',
    );
  });
});

describe('gradientSamples', () => {
  it('holds every chosen colour and the blends between neighbours', () => {
    const samples = gradientSamples(['#000000', '#ffffff', '#ff0000']);
    expect(samples).toEqual(expect.arrayContaining(['#000000', '#ffffff', '#ff0000', '#808080', '#ff8080']));
    expect(samples.length).toBeLessThanOrEqual(32);
  });
});

describe('readableDim: a gradient never makes text hard to read (ADR-0005)', () => {
  const dark: Gradient = { colours: ['#130f40', '#2a1050'], angle: 160, dim: 0.35 };

  it('keeps the chosen strength when text already reads well', () => {
    expect(readableDim(schemeFromSeed('#8f30cf', 'dark').colours, dark)).toBe(0.35);
  });

  it.each([
    ['dark', ['#ffffff', '#ff7ee3']],
    ['light', ['#000000', '#130f40']],
    ['light', ['#ff0000', '#00ff00']],
  ] as const)('%s design over %s: covers the colours just enough', (mode, colours) => {
    const gradient: Gradient = { colours: [...colours], angle: 160, dim: 0 };
    const dim = readableDim(schemeFromSeed('#8f30cf', mode).colours, gradient);
    expect(failuresAt(mode, gradient, 0).length).toBeGreaterThan(0);
    expect(failuresAt(mode, gradient, dim)).toEqual([]);
    expect(failuresAt(mode, gradient, Math.max(0, dim - 0.02)).length).toBeGreaterThan(0);
  });
});
