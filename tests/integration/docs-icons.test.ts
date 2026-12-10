// Keeps docs/reference/icons.md in step with the icon catalogue: every icon has a row with its name and exactly its selectors.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ICON_CATALOGUE, ICON_IDS, ICONS } from '../../src/engine/icons';

const doc = readFileSync(new URL('../../docs/reference/icons.md', import.meta.url), 'utf8');
const rows = new Map(
  doc
    .split(/\r?\n/)
    .filter((line) => line.startsWith('| `'))
    .map((line) => [/^\| `([^`]+)`/.exec(line)?.[1] ?? '', line.split(' | ')] as const),
);

describe('docs/reference/icons.md', () => {
  it('lists exactly the catalogue icons, in order', () => {
    expect([...rows.keys()]).toEqual(ICON_IDS);
  });

  it.each(ICON_IDS)('%s: name and selectors match the code', (id) => {
    const cells = rows.get(id) ?? [];
    const { selectors } = ICON_CATALOGUE[id];
    expect(cells[1]).toBe(ICONS[id]);
    expect(cells[2]?.replace(/ \|$/, '')).toBe(
      selectors.length === 0 ? '(none yet)' : selectors.map((s) => `\`${s}\``).join(', '),
    );
  });
});
