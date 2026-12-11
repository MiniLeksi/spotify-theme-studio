// The Home page (I-009 U-01): the first thing the owner sees. Big doors to everything, plus "Last applied" with a
// one-click way to put that design back.

import type { Theme } from '../../engine/theme';
import { HOME_TEXT } from '../messages';

export type HomeDoor = 'colour' | 'parts' | 'designs' | 'templates' | 'photo' | 'settings';

/**
 * @example
 * <Home savedCount={3} last={theme} onGo={setView} onApplyLast={() => applyTheme(theme)} canApply />
 */
export function Home({
  savedCount,
  last,
  canApply,
  onGo,
  photoReady = false,
  onApplyLast,
}: {
  savedCount: number;
  last: Theme | undefined;
  /** False while Spotify or Spicetify is not ready, or an apply is running. */
  canApply: boolean;
  /** Whether the window can read pictures (the Photo door is "soon" until it can). */
  photoReady?: boolean;
  onGo: (door: HomeDoor) => void;
  onApplyLast: () => void;
}) {
  const doors: { id: HomeDoor; soon?: boolean; extra?: string }[] = [
    { id: 'colour' },
    { id: 'parts' },
    { id: 'designs', extra: HOME_TEXT.savedCount(savedCount) },
    { id: 'templates' },
    { id: 'photo', soon: !photoReady },
    { id: 'settings' },
  ];
  return (
    <section className="home" aria-labelledby="home-title">
      <h2 id="home-title" className="home-title">
        {HOME_TEXT.title}
      </h2>

      <div className="home-last" aria-label={HOME_TEXT.last}>
        <span className="field-label">{HOME_TEXT.last}</span>
        {last === undefined ? (
          <span className="home-last-none">{HOME_TEXT.lastNone}</span>
        ) : (
          <div className="home-last-row">
            <span className="home-swatches" aria-hidden="true">
              {[last.colours.sidebar, last.colours.main, last.colours.button, last.colours.text].map((c, i) => (
                <span key={i} style={{ background: c }} />
              ))}
            </span>
            <strong>{last.name}</strong>
            <button type="button" className="small" disabled={!canApply} onClick={onApplyLast}>
              {HOME_TEXT.applyAgain}
            </button>
          </div>
        )}
      </div>

      <nav className="doors" aria-label={HOME_TEXT.doorsLabel}>
        {doors.map((door) => {
          const text = HOME_TEXT.doors[door.id];
          return (
            <button
              key={door.id}
              type="button"
              className="door"
              disabled={door.soon === true}
              onClick={() => {
                if (door.soon !== true) onGo(door.id);
              }}
            >
              <span className="door-title">{text.title}</span>
              <span className="door-blurb">{text.blurb}</span>
              {door.extra !== undefined && <span className="door-extra">{door.extra}</span>}
            </button>
          );
        })}
      </nav>
    </section>
  );
}
