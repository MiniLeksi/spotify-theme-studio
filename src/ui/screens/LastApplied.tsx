// "Last applied" (I-009 U-01, moved into My designs by I-015): the design that is on Spotify now, with a one-click way to put it
// back. The answer to that click shows beside Apply at the top right of the preview.

import type { Theme } from '../../engine/theme';
import { HOME_TEXT } from '../messages';

/**
 * @example
 * <LastApplied last={theme} canApply onApplyLast={() => applyTheme(theme)} />
 */
export function LastApplied({
  last,
  canApply,
  onApplyLast,
}: {
  last: Theme | undefined;
  /** False while Spotify or Spicetify is not ready, or an apply is running. */
  canApply: boolean;
  onApplyLast: () => void;
}) {
  return (
    <div className="home-last" aria-label={HOME_TEXT.last}>
      <span className="field-label">{HOME_TEXT.last}</span>
      {last === undefined ? (
        <span className="home-last-none">{HOME_TEXT.lastNone}</span>
      ) : (
        <>
          <span className="home-bands" aria-hidden="true">
            {[last.colours.sidebar, last.colours.main, last.colours.button, last.colours.text].map((c, i) => (
              <span key={i} style={{ background: c }} />
            ))}
          </span>
          <div className="home-last-row">
            <strong className="home-last-name">{last.name}</strong>
            <button type="button" className="small" disabled={!canApply} onClick={onApplyLast}>
              {HOME_TEXT.applyAgain}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
