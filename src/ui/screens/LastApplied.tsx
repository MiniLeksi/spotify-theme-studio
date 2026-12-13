// "Last applied" (I-009 U-01, moved into My designs by I-015): the design that is on Spotify now, with a one-click way to put it
// back. The answer to that click shows beside Apply at the top right of the preview.

import type { ReactNode } from 'react';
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
  picture,
  onPeek,
}: {
  last: Theme | undefined;
  /** False while Spotify or Spicetify is not ready, or an apply is running. */
  canApply: boolean;
  onApplyLast: () => void;
  /** The small picture of a design. */
  picture: (theme: Theme) => ReactNode;
  /** The owner is only looking (cursor or keyboard on the picture); undefined when they move on. */
  onPeek: (theme: Theme | undefined) => void;
}) {
  return (
    <div className="home-last" aria-label={HOME_TEXT.last}>
      <span className="field-label">{HOME_TEXT.last}</span>
      {last === undefined ? (
        <span className="home-last-none">{HOME_TEXT.lastNone}</span>
      ) : (
        <>
          <button
            type="button"
            className="design-show"
            aria-label={HOME_TEXT.look}
            onClick={() => {
              onPeek(last);
            }}
            onMouseEnter={() => {
              onPeek(last);
            }}
            onMouseLeave={() => {
              onPeek(undefined);
            }}
            onFocus={() => {
              onPeek(last);
            }}
            onBlur={() => {
              onPeek(undefined);
            }}
          >
            {picture(last)}
          </button>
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
