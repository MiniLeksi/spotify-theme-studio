// The window's own buttons (I-008 U-03): Theme Studio draws its own title bar, so minimise, maximise and close are ours.
// A separate small seam from `Adapters` (those read and write the PC; these only move the window).

import { getCurrentWindow } from '@tauri-apps/api/window';

/** What the title bar can ask of the window. None of them ever rejects. */
export interface WindowControls {
  minimize(): Promise<void>;
  /** Maximises, or restores when already maximised. */
  toggleMaximize(): Promise<void>;
  close(): Promise<void>;
  isMaximized(): Promise<boolean>;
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
};

/** A window that only remembers what was asked of it (tests, and the plain-browser run). */
export interface FakeWindow extends WindowControls {
  calls: ('minimize' | 'toggleMaximize' | 'close')[];
}

/**
 * @example
 * const win = createFakeWindow();
 * await win.toggleMaximize();
 * await win.isMaximized(); // true
 */
export function createFakeWindow(): FakeWindow {
  const calls: FakeWindow['calls'] = [];
  let maximized = false;
  return {
    calls,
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
