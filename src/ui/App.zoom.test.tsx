// @vitest-environment jsdom
// Zoom and the resizable left panel (I-010) inside the whole app.
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createFakeAdapters } from '../adapters/fake';
import { createFakeWindow, type FakeWindow } from '../adapters/windowControls';
import { App, type View } from './App';
import { RESIZE_TEXT as R, SETTINGS_TEXT as S, TITLEBAR_TEXT as T } from './messages';

beforeEach(() => {
  window.localStorage.clear();
  document.documentElement.removeAttribute('style');
});
afterEach(cleanup);

async function open(win: FakeWindow = createFakeWindow(), start: View = 'colour') {
  render(<App adapters={createFakeAdapters()} window={win} start={start} />);
  await screen.findByText('Spicetify 2.46.7');
  // The welcome greets a framed window; one click skips it.
  fireEvent.click(screen.getByRole('heading', { level: 1 }));
  return win;
}
const settingsScreen = () => within(screen.getByRole('region', { name: S.title }));
const stored = () =>
  JSON.parse(window.localStorage.getItem('theme-studio.settings') ?? '{}') as Record<string, unknown>;

describe('zoom buttons', () => {
  it('+ and − step the zoom, ask the window to zoom, show the percent, and remember it', async () => {
    const win = await open();
    fireEvent.click(screen.getByRole('button', { name: T.zoomIn }));
    fireEvent.click(screen.getByRole('button', { name: T.zoomIn }));
    fireEvent.click(screen.getByRole('button', { name: T.zoomOut }));
    expect(win.zooms).toEqual([1.1, 1.25, 1.1]);
    expect(screen.getByRole('button', { name: T.zoomReset }).textContent).toBe('110 %');
    expect(stored().zoom).toBe(1.1);
  });

  it('the percent button goes back to 100 %', async () => {
    const win = await open();
    fireEvent.click(screen.getByRole('button', { name: T.zoomIn }));
    fireEvent.click(screen.getByRole('button', { name: T.zoomReset }));
    expect(win.zooms.at(-1)).toBe(1);
    expect(screen.getByRole('button', { name: T.zoomReset }).textContent).toBe('100 %');
  });

  it('a saved zoom is applied when the app starts, and 100 % asks for nothing', async () => {
    window.localStorage.setItem('theme-studio.settings', JSON.stringify({ zoom: 1.5 }));
    const win = await open();
    expect(win.zooms).toEqual([1.5]);
    cleanup();
    window.localStorage.clear();
    const plain = await open();
    expect(plain.zooms).toEqual([]);
  });

  it('Ctrl and + , Ctrl and − and Ctrl and 0 do the same from the keyboard', async () => {
    const win = await open();
    fireEvent.keyDown(window, { key: '=', ctrlKey: true });
    fireEvent.keyDown(window, { key: '+', ctrlKey: true });
    fireEvent.keyDown(window, { key: '-', ctrlKey: true });
    fireEvent.keyDown(window, { key: '0', ctrlKey: true });
    expect(win.zooms).toEqual([1.1, 1.25, 1.1, 1]);
    fireEvent.keyDown(window, { key: '=' });
    expect(win.zooms).toHaveLength(4);
  });

  it('Settings has the same buttons, and "Back to 100 %"', async () => {
    const win = await open(createFakeWindow(), 'settings');
    fireEvent.click(settingsScreen().getByRole('button', { name: S.zoomIn }));
    expect(win.zooms).toEqual([1.1]);
    fireEvent.click(settingsScreen().getByRole('button', { name: S.zoomReset }));
    expect(win.zooms).toEqual([1.1, 1]);
  });

  it('without a window to ask (the small tests, a plain page) the page itself is zoomed', async () => {
    render(<App adapters={createFakeAdapters()} start="settings" />);
    await screen.findByText('Spicetify 2.46.7');
    fireEvent.click(screen.getByRole('button', { name: S.zoomIn }));
    expect(document.documentElement.style.getPropertyValue('zoom')).toBe('1.1');
    fireEvent.click(screen.getByRole('button', { name: S.zoomReset }));
    expect(document.documentElement.style.getPropertyValue('zoom')).toBe('');
  });
});

describe('resizable left panel', () => {
  const grow = () => document.documentElement.style.getPropertyValue('--panel-grow');
  const width = () => document.documentElement.style.getPropertyValue('--panel-width');

  it('the colour screen has a drag edge; arrow keys widen the panel and its text grows a little with it', async () => {
    await open();
    expect(width()).toBe('260px');
    const edge = screen.getByRole('separator', { name: R.label });
    for (let i = 0; i < 5; i += 1) fireEvent.keyDown(edge, { key: 'ArrowRight', shiftKey: true });
    expect(width()).toBe('500px');
    expect(Number(grow())).toBeGreaterThan(1.1);
    expect(Number(grow())).toBeLessThanOrEqual(1.35);
    expect(stored().panelWidth).toBe(500);
  });

  it('a saved width is used on the next start, and double-click puts it back', async () => {
    window.localStorage.setItem('theme-studio.settings', JSON.stringify({ panelWidth: 420 }));
    await open();
    expect(width()).toBe('420px');
    fireEvent.doubleClick(screen.getByRole('separator', { name: R.label }));
    expect(width()).toBe('260px');
    expect(grow()).toBe('1');
  });

  it('the studio has it whichever menus are open; Settings does not (it uses the full width)', async () => {
    for (const view of ['home', 'parts', 'photo', 'templates', 'designs'] as const) {
      const fake = createFakeAdapters();
      render(
        <App
          adapters={fake}
          start={view}
          window={createFakeWindow()}
          photos={{ read: () => Promise.reject(new Error('x')), fromDataUri: () => Promise.reject(new Error('x')) }}
        />,
      );
      await screen.findByText('Spicetify 2.46.7');
      expect(screen.getByRole('separator', { name: R.label })).toBeTruthy();
      cleanup();
    }
    for (const view of ['settings'] as const) {
      render(<App adapters={createFakeAdapters()} start={view} window={createFakeWindow()} />);
      await screen.findByText('Spicetify 2.46.7');
      expect(screen.queryByRole('separator', { name: R.label })).toBeNull();
      cleanup();
    }
  });

  it('Settings can put the panel back to its normal width', async () => {
    window.localStorage.setItem('theme-studio.settings', JSON.stringify({ panelWidth: 600 }));
    await open(createFakeWindow(), 'settings');
    fireEvent.click(screen.getByRole('button', { name: S.panelReset }));
    expect(width()).toBe('260px');
  });
});
