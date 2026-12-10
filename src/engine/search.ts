// Small search helpers shared by the readability fixes (wallpaper.ts, partStyles.ts).

import { hexToOklch, oklchToHex } from './colour';

/**
 * The smallest whole number in [low, high] for which `ok` holds, or `high` if none does. Binary search: `ok` must get
 * more likely as the number grows (more darkening, text further from its background), so ~7 checks replace up to 100.
 * The answer always satisfies `ok` when `high` does; it is the smallest such number when `ok` is monotonic.
 *
 * @example
 * smallestPassing(0, 90, (p) => p * p >= 50); // 8
 */
export function smallestPassing(low: number, high: number, ok: (n: number) => boolean): number {
  if (!ok(high)) return high;
  let lo = low;
  let hi = high;
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2);
    if (ok(mid)) hi = mid;
    else lo = mid + 1;
  }
  return hi;
}

/**
 * Moves a colour's OKLCH lightness (only lightness: hue and chroma stay) in steps of 0.01 until `ok` accepts it, or
 * until it reaches white (lighter) or black (darker). Returns the colour unchanged when it is already accepted.
 *
 * @example
 * moveLightnessUntil('#203020', true, (hex) => contrastRatio(hex, '#08120a') >= 7); // a lighter green
 */
export function moveLightnessUntil(hex: string, lighter: boolean, ok: (hex: string) => boolean): string {
  if (ok(hex)) return hex;
  const start = hexToOklch(hex);
  const room = Math.max(1, Math.ceil((lighter ? 1 - start.l : start.l) * 100));
  const at = (steps: number) =>
    oklchToHex({ ...start, l: Math.min(1, Math.max(0, start.l + (lighter ? steps : -steps) / 100)) });
  return at(smallestPassing(1, room, (steps) => ok(at(steps))));
}
