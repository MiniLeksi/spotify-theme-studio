// The gothic welcome (I-008 U-04): "Hi Johnny" in glowing letters with blood dripping off them, shown when the app opens.
// It floats over the app and lets clicks through (`pointer-events: none`), so it can never get in the way: any click or
// key press skips it, and it leaves by itself. With "reduce motion" the glow and drips stand still (app.css).

import { useEffect, useRef } from 'react';
import { WELCOME_TEXT } from './messages';

/** How long the welcome stays, in milliseconds (the fade-out in app.css ends exactly then). */
export const WELCOME_MS = 4500;

/** Where each drip hangs (percent from the left), how long it takes to start (s) and how far it runs (em). */
const DRIPS = [
  { left: 6, delay: 0.4, length: 0.5 },
  { left: 17, delay: 1.1, length: 0.9 },
  { left: 29, delay: 0.7, length: 0.6 },
  { left: 41, delay: 1.5, length: 1.1 },
  { left: 53, delay: 0.2, length: 0.7 },
  { left: 66, delay: 1.2, length: 0.5 },
  { left: 78, delay: 0.6, length: 1 },
  { left: 90, delay: 1.0, length: 0.6 },
] as const;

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
        {DRIPS.map((drip) => (
          <span
            key={drip.left}
            className="drip"
            aria-hidden="true"
            style={
              {
                left: `${String(drip.left)}%`,
                animationDelay: `${String(drip.delay)}s`,
                '--run': `${String(drip.length)}em`,
              } as React.CSSProperties
            }
          />
        ))}
        <span className="welcome-skip">{WELCOME_TEXT.skip}</span>
      </div>
    </div>
  );
}
