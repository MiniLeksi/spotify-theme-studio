// @vitest-environment jsdom
// The app's own title bar (I-008 U-03): drag area, minimise, maximise/restore, close.
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { createFakeWindow } from '../adapters/windowControls';
import { TITLEBAR_TEXT as T } from './messages';
import { TitleBar } from './TitleBar';

afterEach(cleanup);

describe('TitleBar', () => {
  it('shows the app name, a drag area, and the three buttons by name', async () => {
    render(<TitleBar window={createFakeWindow()} />);
    await screen.findByRole('button', { name: T.maximize });
    expect(document.querySelector('[data-tauri-drag-region]')).not.toBeNull();
    expect(screen.getByRole('button', { name: T.minimize })).toBeTruthy();
    expect(screen.getByRole('button', { name: T.close })).toBeTruthy();
  });

  it('each button asks the window to do its one job', async () => {
    const win = createFakeWindow();
    render(<TitleBar window={win} />);
    await screen.findByRole('button', { name: T.maximize });
    fireEvent.click(screen.getByRole('button', { name: T.minimize }));
    fireEvent.click(screen.getByRole('button', { name: T.close }));
    fireEvent.click(screen.getByRole('button', { name: T.maximize }));
    await screen.findByRole('button', { name: T.restore });
    expect(win.calls).toEqual(['minimize', 'close', 'toggleMaximize']);
  });

  it('the middle button says Restore while maximised and Maximize again after', async () => {
    render(<TitleBar window={createFakeWindow()} />);
    fireEvent.click(await screen.findByRole('button', { name: T.maximize }));
    fireEvent.click(await screen.findByRole('button', { name: T.restore }));
    expect(await screen.findByRole('button', { name: T.maximize })).toBeTruthy();
  });

  it('follows a resize done some other way (double-click on the bar, Windows snap)', async () => {
    const win = createFakeWindow();
    render(<TitleBar window={win} />);
    await screen.findByRole('button', { name: T.maximize });
    await win.toggleMaximize(); // done by the system, not by our button
    await act(async () => {
      window.dispatchEvent(new Event('resize'));
      await Promise.resolve();
    });
    expect(await screen.findByRole('button', { name: T.restore })).toBeTruthy();
  });

  it('every button is reachable and operable with the keyboard (real buttons, in order)', async () => {
    render(<TitleBar window={createFakeWindow()} />);
    await screen.findByRole('button', { name: T.maximize });
    const buttons = screen.getAllByRole('button');
    expect(buttons.map((b) => b.getAttribute('type'))).toEqual(['button', 'button', 'button']);
    expect(buttons.map((b) => b.getAttribute('aria-label'))).toEqual([T.minimize, T.maximize, T.close]);
  });

  it('has zoom out, the current zoom and zoom in when asked to; the buttons report what was pressed', async () => {
    const pressed: string[] = [];
    render(
      <TitleBar
        window={createFakeWindow()}
        zoom={1.25}
        onZoom={(change) => {
          pressed.push(change);
        }}
      />,
    );
    await screen.findByRole('button', { name: T.maximize });
    fireEvent.click(screen.getByRole('button', { name: T.zoomOut }));
    fireEvent.click(screen.getByRole('button', { name: T.zoomIn }));
    fireEvent.click(screen.getByRole('button', { name: T.zoomReset }));
    expect(pressed).toEqual(['out', 'in', 'reset']);
    expect(screen.getByRole('button', { name: T.zoomReset }).textContent).toBe('125 %');
  });

  it('the zoom buttons stop at the ends', async () => {
    const { rerender } = render(<TitleBar window={createFakeWindow()} zoom={3} onZoom={() => undefined} />);
    await screen.findByRole('button', { name: T.maximize });
    expect(screen.getByRole('button', { name: T.zoomIn })).toHaveProperty('disabled', true);
    rerender(<TitleBar window={createFakeWindow()} zoom={0.5} onZoom={() => undefined} />);
    expect(screen.getByRole('button', { name: T.zoomOut })).toHaveProperty('disabled', true);
  });

  it('has no zoom buttons when it is not given a way to zoom', async () => {
    render(<TitleBar window={createFakeWindow()} />);
    await screen.findByRole('button', { name: T.maximize });
    expect(screen.queryByRole('button', { name: T.zoomIn })).toBeNull();
  });
});
