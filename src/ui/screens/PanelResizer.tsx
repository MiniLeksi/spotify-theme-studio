// The drag edge of the left panel (I-010). A `separator` the mouse can drag and the keyboard can move; it only reports a
// width, and App stores it. The CSS makes the panel's text grow with the width (`--panel-grow`).

import { useEffect, useRef, useState } from 'react';
import { RESIZE_TEXT as T } from '../messages';
import { clampPanelWidth, DEFAULT_PANEL_WIDTH, MAX_PANEL_WIDTH, MIN_PANEL_WIDTH } from '../zoom';

/** How far an arrow key moves the edge, and with Shift. */
const STEP = 16;
const BIG_STEP = 48;

/**
 * @example
 * <PanelResizer width={settings.panelWidth} onChange={(w) => setSettings({ ...settings, panelWidth: w })} />
 */
export function PanelResizer({ width, onChange }: { width: number; onChange: (width: number) => void }) {
  const [dragging, setDragging] = useState(false);
  const handle = useRef<HTMLDivElement>(null);

  // While dragging, follow the mouse anywhere in the window (it often leaves the thin handle).
  useEffect(() => {
    if (!dragging) return;
    const move = (event: MouseEvent) => {
      const left = handle.current?.parentElement?.getBoundingClientRect().left ?? 0;
      onChange(clampPanelWidth(event.clientX - left));
    };
    const stop = () => {
      setDragging(false);
    };
    window.addEventListener('mousemove', move);
    window.addEventListener('mouseup', stop);
    return () => {
      window.removeEventListener('mousemove', move);
      window.removeEventListener('mouseup', stop);
    };
  }, [dragging, onChange]);

  return (
    <div
      ref={handle}
      role="separator"
      aria-orientation="vertical"
      aria-label={T.label}
      title={T.hint}
      aria-valuemin={MIN_PANEL_WIDTH}
      aria-valuemax={MAX_PANEL_WIDTH}
      aria-valuenow={width}
      tabIndex={0}
      className={dragging ? 'panel-resizer panel-resizer-on' : 'panel-resizer'}
      onMouseDown={(event) => {
        event.preventDefault();
        setDragging(true);
      }}
      onDoubleClick={() => {
        onChange(DEFAULT_PANEL_WIDTH);
      }}
      onKeyDown={(event) => {
        const step = event.shiftKey ? BIG_STEP : STEP;
        if (event.key === 'ArrowRight') onChange(clampPanelWidth(width + step));
        else if (event.key === 'ArrowLeft') onChange(clampPanelWidth(width - step));
        else if (event.key === 'Home') onChange(DEFAULT_PANEL_WIDTH);
        else if (event.key === 'End') onChange(MAX_PANEL_WIDTH);
        else return;
        event.preventDefault();
      }}
    />
  );
}
