// The browser speed tests run on GitHub's slower, shared computers too, so each time budget there is multiplied by the margin
// GitHub sets (PERF_MARGIN, tests/perf/budget.ts). One that was not failed a release at 51.4 ms (2026-12-12).
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

describe('browser speed tests', () => {
  it('regression: every median time budget allows for a slower shared computer', () => {
    const budgets = readdirSync('tests/e2e')
      .filter((file) => file.endsWith('.spec.ts'))
      .flatMap((file) =>
        readFileSync(`tests/e2e/${file}`, 'utf8')
          .split('\n')
          .filter((line) => line.includes('expect(median'))
          .map((line) => `${file}: ${line.trim()}`),
      );
    expect(budgets.length).toBeGreaterThanOrEqual(2);
    expect(budgets.filter((line) => !line.includes('perfMargin()'))).toEqual([]);
  });
});
