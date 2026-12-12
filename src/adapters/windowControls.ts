// The window's own buttons (I-008 U-03): Morphfy JS Atelier draws its own title bar, so minimise, maximise and close are ours.
// A separate small seam from `Adapters` (those read and write the PC; these only move the window).

import { getCurrentWebview } from '@tauri-apps/api/webview';
import { getCurrentWindow } from '@tauri-apps/api/window';

/** What the title bar can ask of the window. None of them ever rejects. */
export interface WindowControls {
  minimize(): Promise<void>;
  /** Maximises, or restores when already maximised. */
  toggleMaximize(): Promise<void>;
  close(): Promise<void>;
  isMaximized(): Promise<boolean>;
  /** Zooms the whole window like a browser does (1 = 100 %): buttons, text and spacing, and the layout re-flows for the smaller room. */
  setZoom(factor: number): Promise<void>;
}

/** The real window (inside the Tauri shell). A failing call is swallowed: a title-bar button must never crash the UI. */
export const tauriWindow: WindowControls = {
  minimize: () =>
    getCurrentWindow()
      .minimize()
      .catch(() => undefined),
  toggleMaximize: () =>
    getCurrentWindow()
      .toggleMaximize()
      .catch(() => undefined),
  close: () =>
    getCurrentWindow()
      .close()
      .catch(() => undefined),
  isMaximized: () =>
    getCurrentWindow()
      .isMaximized()
      .catch(() => false),
  setZoom: (factor) =>
    getCurrentWebview()
      .setZoom(factor)
      .catch(() => undefined),
};

/** A window that only remembers what was asked of it (tests, and the plain-browser run). */
export interface FakeWindow extends WindowControls {
  calls: ('minimize' | 'toggleMaximize' | 'close')[];
  /** Every zoom level asked for, in order. */
  zooms: number[];
}

/**
 * @example
 * const win = createFakeWindow();
 * await win.toggleMaximize();
 * await win.isMaximized(); // true
 */
export function createFakeWindow(): FakeWindow {
  const calls: FakeWindow['calls'] = [];
  const zooms: number[] = [];
  let maximized = false;
  return {
    calls,
    zooms,
    setZoom: (factor) => Promise.resolve(void zooms.push(factor)),
    minimize: () => Promise.resolve(void calls.push('minimize')),
    toggleMaximize: () => {
      calls.push('toggleMaximize');
      maximized = !maximized;
      return Promise.resolve();
    },
    close: () => Promise.resolve(void calls.push('close')),
    isMaximized: () => Promise.resolve(maximized),
  };
}

/**
 * A window for a plain browser (development, the browser tests): the buttons are the wrapped window's, and zoom is done by the
 * page itself with CSS `zoom` (the real app zooms the webview instead, which also makes the layout respond to the smaller room).
 *
 * @example
 * const win = cssZoomWindow(createFakeWindow());
 */
export function cssZoomWindow(base: WindowControls, root: HTMLElement = document.documentElement): WindowControls {
  return {
    ...base,
    setZoom: (factor) => {
      if (factor === 1) root.style.removeProperty('zoom');
      else root.style.setProperty('zoom', String(factor));
      return base.setZoom(factor);
    },
  };
}
