// Keeps docs/reference/bundled-assets.md in step with the bundled font list: every font has a row with its family and licence.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { BUNDLED_FONTS } from '../../src/engine/fonts';

const doc = readFileSync(new URL('../../docs/reference/bundled-assets.md', import.meta.url), 'utf8');
const fontRows = new Map(
  doc
    .split(/\r?\n/)
    .filter((line) => line.startsWith('| `'))
    .map((line) => [/^\| `([^`]+)`/.exec(line)?.[1] ?? '', line.split(' | ')] as const),
);

/** How the page writes a weight list: a range for consecutive hundreds, otherwise a comma list. */
function weightsCell(weights: readonly number[]): string {
  const low = Math.min(...weights);
  const high = Math.max(...weights);
  const consecutive = weights.length === (high - low) / 100 + 1;
  if (weights.length === 1) return String(low);
  return consecutive && weights.length > 2 ? `${String(low)}–${String(high)}` : weights.join(', ');
}

describe('docs/reference/bundled-assets.md', () => {
  it('lists exactly the bundled fonts, in order', () => {
    expect([...fontRows.keys()]).toEqual(BUNDLED_FONTS.map((f) => f.id));
  });

  it.each(BUNDLED_FONTS.map((f) => [f.id, f] as const))(
    '%s: family, group, weights and licence match the code',
    (id, font) => {
      const cells = fontRows.get(id) ?? [];
      expect(cells[1]).toBe(font.family);
      expect(cells[2]).toBe(font.group);
      expect(cells[3]).toBe(weightsCell(font.weights));
      expect(cells[4]).toBe(font.licence);
    },
  );
});
