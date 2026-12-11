// Theme Studio's own title bar (I-008 U-03), in place of the generic Windows one. The empty parts of the bar are the drag
// area (`data-tauri-drag-region`: Tauri moves the window on drag and maximises it on double-click); the three buttons are
// ordinary buttons, so the keyboard and screen readers work.

import { useEffect, useState } from 'react';
import type { WindowControls } from '../adapters';
import { APP_TITLE, TITLEBAR_TEXT } from './messages';

/**
 * @example
 * <TitleBar window={windowControls()} />
 */
export function TitleBar({ window: win }: { window: WindowControls }) {
  const [maximized, setMaximized] = useState(false);

  // The bar can be maximised by a double-click or a Windows snap too, so follow every resize, not just our button.
  useEffect(() => {
    let live = true;
    const refresh = () => {
      void win.isMaximized().then((value) => {
        if (live) setMaximized(value);
      });
    };
    refresh();
    window.addEventListener('resize', refresh);
    return () => {
      live = false;
      window.removeEventListener('resize', refresh);
    };
  }, [win]);

  return (
    <div className="titlebar" data-tauri-drag-region>
      <span className="led led-small" aria-hidden="true" data-tauri-drag-region />
      <span className="titlebar-name" data-tauri-drag-region>
        {APP_TITLE}
      </span>
      <div className="window-buttons">
        <button
          type="button"
          className="window-button"
          aria-label={TITLEBAR_TEXT.minimize}
          onClick={() => {
            void win.minimize();
          }}
        >
          <svg viewBox="0 0 12 12" aria-hidden="true">
            <path d="M2 6h8" />
          </svg>
        </button>
        <button
          type="button"
          className="window-button"
          aria-label={maximized ? TITLEBAR_TEXT.restore : TITLEBAR_TEXT.maximize}
          onClick={() => {
            void win.toggleMaximize().then(() => win.isMaximized().then(setMaximized));
          }}
        >
          <svg viewBox="0 0 12 12" aria-hidden="true">
            {maximized ? <path d="M4 2h6v6M2 4h6v6H2z" /> : <path d="M2 2h8v8H2z" />}
          </svg>
        </button>
        <button
          type="button"
          className="window-button window-close"
          aria-label={TITLEBAR_TEXT.close}
          onClick={() => {
            void win.close();
          }}
        >
          <svg viewBox="0 0 12 12" aria-hidden="true">
            <path d="M2 2l8 8M10 2l-8 8" />
          </svg>
        </button>
      </div>
    </div>
  );
}
