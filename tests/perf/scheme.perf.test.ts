// Budget (docs/reference/testing.md §3): schemeFromSeed + readability enforcement < 2 ms.
import { describe, it } from 'vitest';
import { schemeFromSeed } from '../../src/engine/scheme';
import { expectWithinBudget } from './budget';

describe('scheme generator budget', () => {
  it('builds a readable dark scheme in under 2 ms', () => {
    expectWithinBudget('schemeFromSeed dark', () => schemeFromSeed('#7b2cbf', 'dark'), 2);
  });

  it('builds a readable light scheme in under 2 ms', () => {
    expectWithinBudget('schemeFromSeed light', () => schemeFromSeed('#7b2cbf', 'light'), 2);
  });
});
