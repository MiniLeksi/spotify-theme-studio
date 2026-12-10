// Seeded pseudo-random numbers. The engine must be deterministic (palette-rules invariant 3): the same photo
// or seed always gives the same theme, so Math.random() is never used in src/engine.

/**
 * Returns a generator of numbers in [0, 1) that repeats exactly for the same seed (mulberry32: tiny, fast,
 * and statistically good enough for k-means seeding and property tests; not for anything secret).
 *
 * @example
 * const next = seededRandom(42);
 * next(); // same value every run
 */
export function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}
