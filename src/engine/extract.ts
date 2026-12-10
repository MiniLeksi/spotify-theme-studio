// Photo → palette → readable scheme (I-004 U-01). Pixels come in as RGBA bytes (a canvas ImageData), so the engine
// stays pure (palette-rules invariant 4). Deterministic: the k-means starts from a fixed seed (invariant 3).
//
// How: every visible pixel is counted into a 32×32×32 colour histogram (5 bits per channel), which makes the cost
// independent of the photo's size after one pass. The occupied buckets are then grouped by a weighted k-means in
// OKLab (where distance matches how different colours look), seeded with k-means++.

import { hexToOklch, oklabToOklch, oklchToHex, rgbToOklab, type Oklab } from './colour';
import type { Mode, ReadabilityResult } from './contrast';
import { seededRandom } from './random';
import { schemeFromColours, type Fill } from './scheme';

/** One colour of a photo: its hex and the share of the visible picture it covers (0–1). */
export interface Swatch {
  hex: string;
  share: number;
}

/** A scheme made from a photo, plus which swatch became the accent (saved as `source.accentIndex`). */
export interface PhotoScheme extends ReadabilityResult {
  accentIndex: number;
}

/** Pixels at least this opaque count (0–255). See-through pixels of PNG cut-outs are not part of the picture. */
const MIN_ALPHA = 128;
const MAX_K = 16;
const MAX_ITERATIONS = 24;
/** Fixed k-means++ seed: the same photo must always give the same palette. */
const KMEANS_SEED = 0x5eed;
/** Below this chroma a swatch counts as grey; a photo with only greys keeps its dominant colour as the accent. */
const GREY_CHROMA = 0.03;

/**
 * Finds the main colours of a picture, biggest area first.
 *
 * @param pixels RGBA bytes, row by row (`ImageData.data`); the UI downsizes photos to about 128×128 first
 * @param k      how many colours at most (1–16, default 6); fewer come back if the picture has fewer
 * @returns swatches sorted by share (largest first, ties by hex); `[]` if no pixel is visible
 * @example
 * extractPalette(ctx.getImageData(0, 0, 128, 128).data, 128, 128);
 * // [{ hex: '#101828', share: 0.61 }, { hex: '#c8b89a', share: 0.27 }, …]
 */
export function extractPalette(pixels: Uint8ClampedArray, width: number, height: number, k = 6): Swatch[] {
  const expected = width * height * 4;
  if (pixels.length !== expected) {
    throw new RangeError(
      `Expected ${String(expected)} bytes for a ${String(width)}×${String(height)} picture (4 per pixel), got ${String(pixels.length)}.`,
    );
  }
  if (!Number.isInteger(k) || k < 1 || k > MAX_K) {
    throw new RangeError(`k must be a whole number from 1 to ${String(MAX_K)}, not ${String(k)}.`);
  }

  const points = histogram(pixels);
  if (points.length === 0) return [];
  const clusters = points.length <= k ? points : kMeans(points, k);
  return toSwatches(clusters);
}

/** A weighted colour: an occupied histogram bucket, or a k-means cluster. */
interface Point {
  lab: Oklab;
  weight: number;
}

/** A histogram point during k-means: its nearest-centre distance (k-means++) and its cluster. */
interface Member extends Point {
  nearest: number;
  cluster: number;
}

/** Reads a typed-array entry; indexes are always in range here, so the fallback never applies. */
const at = (array: ArrayLike<number>, index: number): number => array[index] ?? 0;

function histogram(pixels: Uint8ClampedArray): Point[] {
  const buckets = 1 << 15;
  const count = new Uint32Array(buckets);
  const sumR = new Float64Array(buckets);
  const sumG = new Float64Array(buckets);
  const sumB = new Float64Array(buckets);
  for (let i = 0; i < pixels.length; i += 4) {
    if (at(pixels, i + 3) < MIN_ALPHA) continue;
    const r = at(pixels, i);
    const g = at(pixels, i + 1);
    const b = at(pixels, i + 2);
    const key = ((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3);
    count[key] = at(count, key) + 1;
    sumR[key] = at(sumR, key) + r;
    sumG[key] = at(sumG, key) + g;
    sumB[key] = at(sumB, key) + b;
  }
  const points: Point[] = [];
  // Buckets are visited in key order, so the point order (and so the result) never depends on pixel order.
  for (let key = 0; key < buckets; key++) {
    const n = at(count, key);
    if (n === 0) continue;
    // The bucket's mean colour, not its corner, so a flat colour comes back exactly.
    const lab = rgbToOklab({ r: at(sumR, key) / n / 255, g: at(sumG, key) / n / 255, b: at(sumB, key) / n / 255 });
    points.push({ lab, weight: n });
  }
  return points;
}

const distance2 = (p: Oklab, q: Oklab) => (p.l - q.l) ** 2 + (p.a - q.a) ** 2 + (p.b - q.b) ** 2;

/** Picks a member with probability proportional to `weightOf` (deterministic for a given `next`). */
function weightedPick(members: readonly Member[], weightOf: (m: Member) => number, next: () => number): Member {
  let target = next() * members.reduce((sum, m) => sum + weightOf(m), 0);
  for (const m of members) {
    target -= weightOf(m);
    if (target < 0) return m;
  }
  return members[members.length - 1] as Member; // only reached through floating-point rounding
}

/** The index of the centre nearest to `lab` (first one on ties). */
function nearestCentre(lab: Oklab, centres: readonly Oklab[]): number {
  let best = 0;
  let bestDistance = Infinity;
  centres.forEach((c, j) => {
    const d = distance2(lab, c);
    if (d < bestDistance) {
      bestDistance = d;
      best = j;
    }
  });
  return best;
}

/** Weighted k-means; only called with more distinct points than k, so every centre start is a different colour. */
function kMeans(points: readonly Point[], k: number): Point[] {
  const next = seededRandom(KMEANS_SEED);
  const members: Member[] = points.map((p) => ({ ...p, nearest: Infinity, cluster: -1 }));

  // k-means++: the first centre by pixel count, each next one favouring colours far from the centres so far.
  const centres: Oklab[] = [];
  let weightOf = (m: Member) => m.weight;
  while (centres.length < k) {
    const chosen = weightedPick(members, weightOf, next).lab;
    centres.push(chosen);
    for (const m of members) m.nearest = Math.min(m.nearest, distance2(m.lab, chosen));
    weightOf = (m) => m.weight * m.nearest;
  }

  // Lloyd iterations on the weighted points until no point changes cluster.
  for (let iteration = 0; iteration < MAX_ITERATIONS; iteration++) {
    let changed = 0;
    for (const m of members) {
      const cluster = nearestCentre(m.lab, centres);
      if (cluster !== m.cluster) changed++;
      m.cluster = cluster;
    }
    if (changed === 0) break;
    for (let j = 0; j < centres.length; j++) {
      const inCluster = members.filter((m) => m.cluster === j);
      const w = inCluster.reduce((sum, m) => sum + m.weight, 0);
      if (w === 0) continue; // an emptied cluster keeps its centre and is dropped below
      centres[j] = {
        l: inCluster.reduce((sum, m) => sum + m.lab.l * m.weight, 0) / w,
        a: inCluster.reduce((sum, m) => sum + m.lab.a * m.weight, 0) / w,
        b: inCluster.reduce((sum, m) => sum + m.lab.b * m.weight, 0) / w,
      };
    }
  }

  return centres
    .map((lab, j) => ({ lab, weight: members.reduce((sum, m) => sum + (m.cluster === j ? m.weight : 0), 0) }))
    .filter((c) => c.weight > 0);
}
function toSwatches(clusters: Point[]): Swatch[] {
  const total = clusters.reduce((sum, c) => sum + c.weight, 0);
  // Two clusters can round to the same hex; they are one colour to the owner, so their shares are merged.
  const byHex = new Map<string, number>();
  for (const c of clusters) {
    const hex = oklchToHex(oklabToOklch(c.lab));
    byHex.set(hex, (byHex.get(hex) ?? 0) + c.weight);
  }
  return [...byHex]
    .map(([hex, weight]) => ({ hex, share: weight / total }))
    .sort((p, q) => q.share - p.share || (p.hex < q.hex ? -1 : 1));
}

/**
 * Chooses the swatch that makes the best accent: colourful, not too dark or light, and not a speck.
 * A grey photo keeps its dominant colour (index 0).
 *
 * @returns an index into `swatches`
 * @example
 * pickAccent([{ hex: '#c8b89a', share: 0.9 }, { hex: '#ff7a1a', share: 0.1 }]); // 1
 */
export function pickAccent(swatches: readonly Swatch[]): number {
  if (swatches.length === 0) throw new RangeError('The picture has no colours to choose from.');
  let best = 0;
  let bestScore = -1;
  swatches.forEach(({ hex, share }, i) => {
    const { l, c } = hexToOklch(hex);
    if (c < GREY_CHROMA) return;
    // Very dark or very light colours make weak buttons even when vivid.
    const tone = l < 0.3 || l > 0.92 ? 0.5 : 1;
    const score = c * share ** 0.3 * tone;
    if (score > bestScore) {
      bestScore = score;
      best = i;
    }
  });
  return best;
}

/**
 * A readable scheme from a photo's swatches: the dominant colour (swatch 0) tints the backgrounds, the accent
 * (chosen by {@link pickAccent}, or by the owner) colours the buttons.
 *
 * @example
 * const swatches = extractPalette(pixels, 128, 128);
 * const { colours, accentIndex } = schemeFromPhoto(swatches, { mode: 'dark' });
 */
export function schemeFromPhoto(
  swatches: readonly Swatch[],
  options: { mode: Mode; fill?: Fill; accentIndex?: number },
): PhotoScheme {
  const dominant = swatches[0];
  if (!dominant) throw new RangeError('The picture has no colours to choose from.');
  const accentIndex = options.accentIndex ?? pickAccent(swatches);
  const accent = swatches[accentIndex];
  if (!Number.isInteger(accentIndex) || !accent) {
    throw new RangeError(`accentIndex ${String(accentIndex)} is not one of the ${String(swatches.length)} swatches.`);
  }
  const result = schemeFromColours({ accent: accent.hex, surface: dominant.hex }, options.mode, options.fill);
  return { ...result, accentIndex };
}
