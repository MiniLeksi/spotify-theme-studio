// Budget (docs/reference/testing.md §3, palette-rules): extractPalette on a 128×128 photo < 50 ms. Noise is the
// worst case (every histogram bucket different), so a real photo is faster.
import { describe, it } from 'vitest';
import { extractPalette, schemeFromPhoto } from '../../src/engine/extract';
import { seededRandom } from '../../src/engine/random';
import { expectWithinBudget } from './budget';

const next = seededRandom(128);
const noise = new Uint8ClampedArray(128 * 128 * 4).map((_, i) => (i % 4 === 3 ? 255 : Math.floor(next() * 256)));

describe('photo palette budget', () => {
  it('extracts the palette of a 128×128 photo in under 50 ms', () => {
    expectWithinBudget('extractPalette 128×128 noise', () => extractPalette(noise, 128, 128), 50);
  });

  it('turns a palette into a readable scheme in under 2 ms', () => {
    const swatches = extractPalette(noise, 128, 128);
    expectWithinBudget('schemeFromPhoto', () => schemeFromPhoto(swatches, { mode: 'dark' }), 2);
  });
});
