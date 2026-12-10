// A Spotify look-alike painted only with Spicetify's colour names (`--spice-<role>`, the same names as color.ini), so what
// the owner sees here is what the roles will do in Spotify. Changing a colour only changes custom properties: one style
// recalculation, no re-layout (the < 50 ms preview budget).

import type { CSSProperties } from 'react';
import { ROLES, type Colours } from '../engine/roles';
import { labelOn } from '../engine/contrast';
import { TEXT } from './messages';

/** `{ '--spice-text': '#f3f6f3', … }` for every role. */
export function spiceVariables(colours: Colours): CSSProperties {
  const vars: Record<string, string> = {};
  for (const role of ROLES) vars[`--spice-${role}`] = colours[role];
  vars['--spice-label-on-button'] = labelOn(colours.button);
  return vars;
}

const TRACKS = [
  ['Night Drive', 'Neon Coast', '3:42'],
  ['Paper Moons', 'The Lanterns', '4:05'],
  ['Slow Burn', 'Ivy Hale', '2:58'],
  ['Undertow', 'Glass Harbour', '3:31'],
] as const;

/**
 * The preview. Decorative (it reads as one image to assistive technology, with a label), so it has no focusable parts.
 *
 * @example
 * <SpotifyPreview colours={design.colours} />
 */
export function SpotifyPreview({ colours }: { colours: Colours }) {
  return (
    <div
      className="spotify"
      style={spiceVariables(colours)}
      role="img"
      aria-label={TEXT.previewLabel}
      data-testid="preview"
    >
      <aside className="sp-sidebar">
        <p className="sp-lib-title">Your Library</p>
        {['Liked Songs', 'Late Night Mix', 'Road Trip', 'Focus Flow'].map((name, i) => (
          <div className={i === 1 ? 'sp-lib-row sp-selected' : 'sp-lib-row'} key={name}>
            <span className="sp-cover" />
            <span>
              <span className="sp-text">{name}</span>
              <span className="sp-subtext">Playlist</span>
            </span>
          </div>
        ))}
      </aside>
      <section className="sp-main">
        <header className="sp-header">
          <span className="sp-subtext">Playlist</span>
          <span className="sp-title">Late Night Mix</span>
          <span className="sp-subtext">24 songs, 1 hr 32 min</span>
        </header>
        <div className="sp-actions">
          <span className="sp-play" aria-hidden="true">
            ▶
          </span>
          <span className="sp-chip">Shuffle</span>
        </div>
        {TRACKS.map(([title, artist, time], i) => (
          <div className={i === 0 ? 'sp-track sp-playing' : 'sp-track'} key={title}>
            <span className="sp-subtext">{i + 1}</span>
            <span>
              <span className="sp-text">{title}</span>
              <span className="sp-subtext">{artist}</span>
            </span>
            <span className="sp-subtext">{time}</span>
          </div>
        ))}
        <div className="sp-cards">
          {['Daily Mix 1', 'Discover Weekly', 'Release Radar'].map((name) => (
            <div className="sp-card" key={name}>
              <span className="sp-cover sp-cover-big" />
              <span className="sp-text">{name}</span>
              <span className="sp-subtext">Made for you</span>
            </div>
          ))}
        </div>
      </section>
      <footer className="sp-player">
        <span>
          <span className="sp-text">Night Drive</span>
          <span className="sp-subtext">Neon Coast</span>
        </span>
        <span className="sp-controls">
          <span className="sp-subtext">⏮</span>
          <span className="sp-pause">❚❚</span>
          <span className="sp-subtext">⏭</span>
        </span>
        <span className="sp-progress">
          <span className="sp-progress-fill" />
        </span>
      </footer>
    </div>
  );
}
