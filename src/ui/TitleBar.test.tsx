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
});
