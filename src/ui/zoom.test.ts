import { describe, expect, it } from 'vitest';
import {
  DEFAULT_PANEL_WIDTH,
  MAX_PANEL_WIDTH,
  MIN_PANEL_WIDTH,
  ZOOM_STEPS,
  clampPanelWidth,
  panelGrow,
  stepZoom,
  zoomPercent,
} from './zoom';

describe('zoom steps', () => {
  it('run from 50 % to 300 %, ascending, and include 100 %', () => {
    expect(ZOOM_STEPS[0]).toBe(0.5);
    expect(ZOOM_STEPS.at(-1)).toBe(3);
    expect(ZOOM_STEPS).toContain(1);
    expect([...ZOOM_STEPS].sort((a, b) => a - b)).toEqual([...ZOOM_STEPS]);
  });

  it('one press of + goes to the next step up, − to the next step down', () => {
    expect(stepZoom(1, 1)).toBe(1.1);
    expect(stepZoom(1, -1)).toBe(0.9);
    expect(stepZoom(1.1, 1)).toBe(1.25);
  });

  it('stops at both ends', () => {
    expect(stepZoom(3, 1)).toBe(3);
    expect(stepZoom(0.5, -1)).toBe(0.5);
  });

  it('a value between steps (an old or odd saved value) moves to the nearest step in that direction', () => {
    expect(stepZoom(1.05, 1)).toBe(1.1);
    expect(stepZoom(1.05, -1)).toBe(1);
    expect(stepZoom(99, -1)).toBe(3);
  });

  it('is shown as a whole percent', () => {
    expect(zoomPercent(1)).toBe('100 %');
    expect(zoomPercent(0.67)).toBe('67 %');
    expect(zoomPercent(1.1)).toBe('110 %');
  });
});

describe('panel width', () => {
  it('is kept between the minimum and the maximum, as a whole number', () => {
    expect(clampPanelWidth(0)).toBe(MIN_PANEL_WIDTH);
    expect(clampPanelWidth(10_000)).toBe(MAX_PANEL_WIDTH);
    expect(clampPanelWidth(300.6)).toBe(301);
    expect(clampPanelWidth(Number.NaN)).toBe(DEFAULT_PANEL_WIDTH);
  });

  it('the text grows only a little with the width: never below normal, never past 1.35 times', () => {
    expect(panelGrow(DEFAULT_PANEL_WIDTH)).toBe(1);
    expect(panelGrow(MIN_PANEL_WIDTH)).toBe(1);
    expect(panelGrow(DEFAULT_PANEL_WIDTH * 1.5)).toBeGreaterThan(1.05);
    expect(panelGrow(DEFAULT_PANEL_WIDTH * 1.5)).toBeLessThan(1.2);
    expect(panelGrow(MAX_PANEL_WIDTH)).toBeLessThanOrEqual(1.35);
    expect(panelGrow(MAX_PANEL_WIDTH)).toBeGreaterThan(1.2);
  });

  it('regression: a wider panel really gets more room, so text spreads onto fewer rows (room = width ÷ text growth)', () => {
    const room = (width: number) => width / panelGrow(width);
    let last = room(MIN_PANEL_WIDTH);
    for (let w = MIN_PANEL_WIDTH + 20; w <= MAX_PANEL_WIDTH; w += 20) {
      expect(room(w)).toBeGreaterThanOrEqual(last);
      last = room(w);
    }
    expect(room(MAX_PANEL_WIDTH)).toBeGreaterThan(room(DEFAULT_PANEL_WIDTH) * 1.9);
    expect(room(DEFAULT_PANEL_WIDTH * 1.5)).toBeGreaterThan(room(DEFAULT_PANEL_WIDTH) * 1.3);
  });
});
