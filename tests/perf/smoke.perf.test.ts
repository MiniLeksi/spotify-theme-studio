// Smoke test for the perf harness itself (I-002 U-08). The real budgets (testing.md §3) get their own
// tests as the engine functions arrive (U-02 onwards).
import { describe, expect, it } from 'vitest';
import { expectWithinBudget, medianMs, perfMargin } from './budget';

describe('perf harness', () => {
  it('passes a trivial budget: serialising a small theme-sized object takes well under 1 ms', () => {
    const theme = {
      id: 'smoke',
      colours: Object.fromEntries(Array.from({ length: 18 }, (_, i) => [`role${String(i)}`, '1db954'])),
    };
    expectWithinBudget('JSON round-trip of an 18-role object', () => JSON.parse(JSON.stringify(theme)), 1);
  });

  it('measures a deliberately slow function as slow (the clock is really being read)', () => {
    const busyWait = () => {
      const end = performance.now() + 2;
      while (performance.now() < end) {
        /* spin for 2 ms */
      }
    };
    expect(medianMs(busyWait, { warmup: 1, runs: 5 })).toBeGreaterThanOrEqual(2);
  });

  it('reads PERF_MARGIN and rejects nonsense instead of silently disabling budgets', () => {
    expect(perfMargin(undefined)).toBe(1);
    expect(perfMargin('2')).toBe(2);
    expect(() => perfMargin('0.5')).toThrow(/PERF_MARGIN/);
    expect(() => perfMargin('fast')).toThrow(/PERF_MARGIN/);
  });
});
