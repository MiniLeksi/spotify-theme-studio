// @vitest-environment jsdom
// The drag edge of the left panel (I-010): mouse drag, arrow keys, double-click to reset, always kept in range.
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { RESIZE_TEXT as T } from '../messages';
import { DEFAULT_PANEL_WIDTH, MAX_PANEL_WIDTH, MIN_PANEL_WIDTH } from '../zoom';
import { PanelResizer } from './PanelResizer';

afterEach(cleanup);

function setup(width = DEFAULT_PANEL_WIDTH) {
  const seen: number[] = [];
  render(
    <div>
      <PanelResizer
        width={width}
        onChange={(w) => {
          seen.push(w);
        }}
      />
    </div>,
  );
  return { seen, handle: screen.getByRole('separator', { name: T.label }) };
}

describe('PanelResizer', () => {
  it('is a vertical separator a keyboard can reach, saying its limits and current width', () => {
    const { handle } = setup(300);
    expect(handle.getAttribute('aria-orientation')).toBe('vertical');
    expect(handle.getAttribute('tabindex')).toBe('0');
    expect(handle.getAttribute('aria-valuemin')).toBe(String(MIN_PANEL_WIDTH));
    expect(handle.getAttribute('aria-valuemax')).toBe(String(MAX_PANEL_WIDTH));
    expect(handle.getAttribute('aria-valuenow')).toBe('300');
  });

  it('dragging with the mouse sets the width to where the pointer is, and stops on release', () => {
    const { handle, seen } = setup();
    fireEvent.mouseDown(handle, { clientX: 260 });
    fireEvent.mouseMove(window, { clientX: 340 });
    fireEvent.mouseMove(window, { clientX: 410 });
    fireEvent.mouseUp(window, { clientX: 410 });
    fireEvent.mouseMove(window, { clientX: 500 });
    expect(seen).toEqual([340, 410]);
  });

  it('a drag never goes outside the allowed range', () => {
    const { handle, seen } = setup();
    fireEvent.mouseDown(handle, { clientX: 260 });
    fireEvent.mouseMove(window, { clientX: 5 });
    fireEvent.mouseMove(window, { clientX: 5000 });
    fireEvent.mouseUp(window);
    expect(seen).toEqual([MIN_PANEL_WIDTH, MAX_PANEL_WIDTH]);
  });

  it('left and right arrows move it by 16 px, with Shift by 48, and never out of range', () => {
    const { handle, seen } = setup(300);
    fireEvent.keyDown(handle, { key: 'ArrowRight' });
    fireEvent.keyDown(handle, { key: 'ArrowLeft' });
    fireEvent.keyDown(handle, { key: 'ArrowRight', shiftKey: true });
    expect(seen).toEqual([316, 284, 348]);
    cleanup();
    const edge = setup(MIN_PANEL_WIDTH);
    fireEvent.keyDown(edge.handle, { key: 'ArrowLeft' });
    expect(edge.seen).toEqual([MIN_PANEL_WIDTH]);
  });

  it('Home and a double-click go back to the normal width; End goes to the widest', () => {
    const { handle, seen } = setup(500);
    fireEvent.keyDown(handle, { key: 'Home' });
    fireEvent.doubleClick(handle);
    fireEvent.keyDown(handle, { key: 'End' });
    expect(seen).toEqual([DEFAULT_PANEL_WIDTH, DEFAULT_PANEL_WIDTH, MAX_PANEL_WIDTH]);
  });

  it('other keys do nothing', () => {
    const { handle, seen } = setup();
    fireEvent.keyDown(handle, { key: 'a' });
    fireEvent.keyDown(handle, { key: 'ArrowUp' });
    expect(seen).toEqual([]);
  });
});
