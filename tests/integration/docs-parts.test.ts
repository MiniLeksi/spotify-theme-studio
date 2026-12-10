// Keeps docs/reference/parts.md in step with the catalogue: every part has a row with its name and exactly its selectors.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { PART_CATALOGUE, PART_IDS, PARTS } from '../../src/engine/parts';

const doc = readFileSync(new URL('../../docs/reference/parts.md', import.meta.url), 'utf8');
const rows = new Map(
  doc
    .split(/\r?\n/)
    .filter((line) => line.startsWith('| `'))
    .map((line) => [/^\| `([^`]+)`/.exec(line)?.[1] ?? '', line.split(' | ')] as const),
);

describe('docs/reference/parts.md', () => {
  it('lists exactly the catalogue parts', () => {
    expect([...rows.keys()]).toEqual(PART_IDS);
  });

  it.each(PART_IDS)('%s: name, kind, selectors and minimum match the code', (id) => {
    const cells = rows.get(id) ?? [];
    const spec = PART_CATALOGUE[id];
    expect(cells[1]).toBe(PARTS[id]);
    expect(cells[2]).toBe(spec.kind);
    expect(cells[3]).toBe(spec.selectors.map((s) => `\`${s}\``).join(', '));
    expect(cells[4]).toBe(spec.allows.join(', '));
    expect(cells[5]?.split(' ')[0]).toBe(spec.background);
    expect(cells[6]?.replace(/ \|$/, '')).toBe(String(spec.minimum));
  });
});
