// Zoom and panel width (I-010): the whole window can be made bigger or smaller like a browser's zoom (buttons, text,
// spacing, everything), and the left panel can be dragged wider, which gives its content real room (text spreads onto fewer rows) and makes the text just a little bigger. Pure helpers only.

/** The zoom levels the + and − buttons step through (1 = 100 %). */
export const ZOOM_STEPS = [0.5, 0.67, 0.8, 0.9, 1, 1.1, 1.25, 1.5, 1.75, 2, 2.5, 3] as const;

/** A zoom level as the whole percent the owner reads. @example zoomPercent(1.1); // '110 %' */
export function zoomPercent(zoom: number): string {
  return `${String(Math.round(zoom * 100))} %`;
}

/**
 * The next zoom level up (`1`) or down (`-1`). A value between two steps moves to the nearest step in that direction,
 * and the ends stay put.
 *
 * @example
 * stepZoom(1, 1); // 1.1
 */
export function stepZoom(current: number, direction: 1 | -1): number {
  const first = ZOOM_STEPS[0];
  const last = ZOOM_STEPS[ZOOM_STEPS.length - 1] ?? first;
  if (direction === 1) return ZOOM_STEPS.find((s) => s > current + 1e-9) ?? last;
  return [...ZOOM_STEPS].reverse().find((s) => s < current - 1e-9) ?? first;
}

export const DEFAULT_PANEL_WIDTH = 260;
export const MIN_PANEL_WIDTH = 200;
export const MAX_PANEL_WIDTH = 720;

/** A panel width kept in range and whole; anything that is not a number gives the normal width. */
export function clampPanelWidth(width: number): number {
  if (!Number.isFinite(width)) return DEFAULT_PANEL_WIDTH;
  return Math.round(Math.min(MAX_PANEL_WIDTH, Math.max(MIN_PANEL_WIDTH, width)));
}

/** How much of the extra width turns into bigger text (the rest is room): a quarter. */
const GROW_SHARE = 0.25;

/**
 * How much bigger the panel's text is than normal for a width: 1 at the normal width or narrower, then growing gently (a quarter
 * of the extra width) up to 1.35 times. Most of the new width is real room, so a sentence that took three rows spreads onto
 * fewer (owner, 2026-12-12: "really expand, not only zoom").
 *
 * @example
 * panelGrow(390); // 1.125
 */
export function panelGrow(width: number): number {
  return Math.min(1.35, Math.max(1, 1 + (width / DEFAULT_PANEL_WIDTH - 1) * GROW_SHARE));
}
