// Integration: one colour → scheme → theme → saved file text → read back → Spicetify files.
// The same path the app takes on Apply and on reopening a saved design (docs/explanation/architecture.md).
import { describe, expect, it } from 'vitest';
import { renderSpicetifyTheme } from '../../src/engine/render';
import { ROLES } from '../../src/engine/roles';
import { schemeFromSeed } from '../../src/engine/scheme';
import { parseTheme, serialiseTheme, type Theme } from '../../src/engine/theme';

describe('theme pipeline', () => {
  it.each([
    ['#7b2cbf', 'dark'],
    ['#e85d04', 'light'],
  ] as const)('a %s %s design survives save + reopen and renders exactly its colours', (seed, mode) => {
    const scheme = schemeFromSeed(seed, mode);
    const theme: Theme = {
      schemaVersion: 1,
      id: 'pipeline-test-abcd',
      name: 'Pipeline test',
      source: { kind: 'colour', seed, fill: mode === 'dark' ? 'deep' : 'light' },
      mode,
      colours: scheme.colours,
      parts: {},
      fonts: [],
      icons: {},
      adjustments: scheme.adjustments.map((a) => a.note),
      createdAt: '2026-12-10T12:00:00Z',
      updatedAt: '2026-12-10T12:00:00Z',
    };

    const reopened = parseTheme(JSON.parse(serialiseTheme(theme)));
    if (!reopened.ok) throw new Error(reopened.error.join('\n'));
    expect(reopened.value).toEqual(theme);

    const { colorIni } = renderSpicetifyTheme(reopened.value);
    for (const role of ROLES) {
      expect(colorIni).toMatch(new RegExp(`^${role} += ${scheme.colours[role].slice(1)}$`, 'm'));
    }
  });
});
