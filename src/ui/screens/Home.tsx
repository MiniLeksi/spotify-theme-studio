// The Home page (I-009 U-01, refreshed in I-014): the first thing the owner sees. Tiles for every screen, grouped by what
// you want to do, plus "Last applied" with a one-click way to put that design back (and the answer to that click right there).

import type { Theme } from '../../engine/theme';
import { Glyph, type GlyphName } from '../glyphs';
import { HOME_TEXT } from '../messages';

export type HomeDoor = 'colour' | 'photo' | 'templates' | 'parts' | 'icons' | 'menus' | 'designs';

const GLYPH: Record<HomeDoor, GlyphName> = {
  colour: 'colour',
  photo: 'photo',
  templates: 'templates',
  parts: 'parts',
  icons: 'icons',
  menus: 'menus',
  designs: 'designs',
};

const GROUPS: { id: 'start' | 'tune' | 'keep'; doors: HomeDoor[] }[] = [
  { id: 'start', doors: ['colour', 'photo', 'templates'] },
  { id: 'tune', doors: ['parts', 'icons', 'menus'] },
  { id: 'keep', doors: ['designs'] },
];

/**
 * @example
 * <Home savedCount={3} last={theme} onGo={setView} onApplyLast={() => applyTheme(theme)} canApply message="" />
 */
export function Home({
  savedCount,
  last,
  canApply,
  onGo,
  photoReady = false,
  onApplyLast,
  message = '',
}: {
  savedCount: number;
  last: Theme | undefined;
  /** False while Spotify or Spicetify is not ready, or an apply is running. */
  canApply: boolean;
  /** Whether the window can read pictures (the Photo tile is "soon" until it can). */
  photoReady?: boolean;
  onGo: (door: HomeDoor) => void;
  onApplyLast: () => void;
  /** What the last Apply said ("Applying…", "Applied.", or the plain-words problem); shown beside the Apply again button. */
  message?: string;
}) {
  const lastCard = (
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
      <p className="home-status" role="status">
        {message}
      </p>
    </div>
  );
  return (
    <section className="home" aria-labelledby="home-title">
      <h2 id="home-title" className="home-title">
        {HOME_TEXT.title}
      </h2>

      <nav className="door-groups" aria-label={HOME_TEXT.doorsLabel}>
        {GROUPS.map((group) => (
          <div key={group.id} className="door-group" role="group" aria-labelledby={`group-${group.id}`}>
            <h3 id={`group-${group.id}`} className="door-group-title">
              {HOME_TEXT.groups[group.id]}
            </h3>
            {group.id === 'keep' && lastCard}
            <div className="doors">
              {group.doors.map((id) => {
                const text = HOME_TEXT.doors[id];
                const soon = id === 'photo' && !photoReady;
                return (
                  <button
                    key={id}
                    type="button"
                    className={`door door-${id}`}
                    aria-label={text.title}
                    aria-describedby={`door-${id}-blurb`}
                    disabled={soon}
                    onClick={() => {
                      if (!soon) onGo(id);
                    }}
                  >
                    <span className="door-glyph">
                      <Glyph name={GLYPH[id]} size={26} />
                    </span>
                    <span className="door-title" aria-hidden="true">
                      {text.title}
                    </span>
                    <span id={`door-${id}-blurb`} className="door-blurb">
                      {text.blurb}
                    </span>
                    {id === 'designs' && <span className="door-extra">{HOME_TEXT.savedCount(savedCount)}</span>}
                    {soon && <span className="door-extra">{HOME_TEXT.soon}</span>}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>
    </section>
  );
}
