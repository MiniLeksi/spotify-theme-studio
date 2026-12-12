// The welcome (I-008 U-04): "Welcome <name>" in flowing script with the app's name under it, fading in and out when the app
// opens. It floats over the app and lets clicks through (`pointer-events: none`), so it can never get in the way: any click
// or key press skips it, and it leaves by itself. With "reduce motion" it does not animate (app.css).

import { useEffect, useRef } from 'react';
import { WELCOME_TEXT } from './messages';

/** How long the welcome stays, in milliseconds (the fade-out in app.css ends exactly then). */
export const WELCOME_MS = 4500;

/**
 * @example
 * {greeting && <Welcome name="Johnny" onDone={() => setGreeting(false)} />}
 */
export function Welcome({ name, onDone }: { name: string; onDone: () => void }) {
  const done = useRef(onDone);

  // Keep the newest callback without re-running the timer effect.
  useEffect(() => {
    done.current = onDone;
  }, [onDone]);

  useEffect(() => {
    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      done.current();
    };
    const timer = window.setTimeout(finish, WELCOME_MS);
    window.addEventListener('pointerdown', finish);
    window.addEventListener('keydown', finish);
    return () => {
      finished = true;
      window.clearTimeout(timer);
      window.removeEventListener('pointerdown', finish);
      window.removeEventListener('keydown', finish);
    };
  }, []);

  return (
    <div className="welcome" role="region" aria-label={WELCOME_TEXT.label} data-click-through="true">
      <div className="welcome-words">
        <span className="welcome-text">{WELCOME_TEXT.greeting(name)}</span>
        <span className="welcome-to">{WELCOME_TEXT.to}</span>
        <span className="welcome-skip">{WELCOME_TEXT.skip}</span>
      </div>
    </div>
  );
}
