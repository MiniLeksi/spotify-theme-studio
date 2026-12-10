// Performance budgets (docs/reference/testing.md §3). Perf tests are the one place that reads the real clock;
// to keep them stable they take the MEDIAN of many runs after a warm-up, not a single timing.
import { expect } from 'vitest';

/**
 * Extra slack for slow machines: `PERF_MARGIN=2 npm run test:perf` doubles every budget (testing.md §3).
 * Defaults to 1; anything that isn't a number ≥ 1 is rejected so a typo can't silently disable the budgets.
 */
export function perfMargin(raw: string | undefined = process.env.PERF_MARGIN): number {
  if (raw === undefined || raw === '') return 1;
  const value = Number(raw);
  if (!Number.isFinite(value) || value < 1) throw new Error(`PERF_MARGIN must be a number ≥ 1, got "${raw}"`);
  return value;
}

/**
 * Median wall-clock time of `fn` in milliseconds.
 *
 * @example
 * const ms = medianMs(() => schemeFromSeed('#1db954', 'dark'));
 */
export function medianMs(fn: () => unknown, { warmup = 20, runs = 101 } = {}): number {
  for (let i = 0; i < warmup; i++) fn();
  const samples: number[] = [];
  for (let i = 0; i < runs; i++) {
    const start = performance.now();
    fn();
    samples.push(performance.now() - start);
  }
  samples.sort((a, b) => a - b);
  return samples[Math.floor(samples.length / 2)] ?? Number.NaN;
}

/**
 * Fails the test when `fn`'s median time exceeds `budgetMs` × PERF_MARGIN. The message names the budget,
 * so a red perf test says what was slow and by how much.
 *
 * @example
 * expectWithinBudget('schemeFromSeed + readability', () => schemeFromSeed('#1db954', 'dark'), 2);
 */
export function expectWithinBudget(name: string, fn: () => unknown, budgetMs: number): number {
  const limit = budgetMs * perfMargin();
  const median = medianMs(fn);
  expect(median, `${name}: median ${median.toFixed(3)} ms, budget ${String(limit)} ms`).toBeLessThan(limit);
  return median;
}
