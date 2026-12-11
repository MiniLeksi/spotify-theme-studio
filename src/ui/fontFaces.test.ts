import { describe, expect, it } from 'vitest';
import type { FontRef } from '../engine/theme';
import { previewFontFaces } from './fontFaces';

const inter: FontRef = {
  id: 'inter',
  family: 'Inter',
  source: 'bundled',
  file: 'assets/fonts/inter.woff2',
  weights: [100, 900],
};
const georgia: FontRef = { id: 'win-georgia', family: 'Georgia', source: 'windows', weights: [400, 700] };
const URI = 'data:font/woff2;base64,AAAA';

describe('previewFontFaces', () => {
  it('makes a rule for each font whose file has been read', () => {
    expect(previewFontFaces([inter], { inter: URI })).toBe(
      `@font-face { font-family: "Inter"; src: url("${URI}") format("woff2"); font-weight: 100 900; }`,
    );
  });

  it('skips Windows fonts and fonts still loading', () => {
    expect(previewFontFaces([georgia, inter], { 'win-georgia': URI })).toBe('');
  });

  it('refuses a file that is not a plain WOFF2 data URI (no CSS can be smuggled in)', () => {
    expect(previewFontFaces([inter], { inter: 'data:font/woff2;base64,AAAA"); } body { display:none' })).toBe('');
  });
});
