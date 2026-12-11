// Zoom and panel width (I-010): the whole window can be made bigger or smaller like a browser's zoom (buttons, text,
// spacing, everything), and the left panel can be dragged wider, which also makes its text grow. Pure helpers only.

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

/**
 * How much bigger the panel's text is than normal for a width: 1 at the normal width or narrower, growing with the width
 * up to 1.75 times.
 *
 * @example
 * panelGrow(390); // 1.5
 */
export function panelGrow(width: number): number {
  return Math.min(1.75, Math.max(1, width / DEFAULT_PANEL_WIDTH));
}
