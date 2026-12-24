// A Spotify look-alike painted only with Spicetify's colour names (`--spice-<role>`, the same names as color.ini), so what
// the owner sees here is what the roles will do in Spotify. Changing a colour only changes custom properties: one style
// recalculation, no re-layout (the < 50 ms preview budget).
// Part editor (I-006 U-03): every element that stands for a part carries `data-part="<PartId>"`. Clicking one selects it,
// and the element is drawn from the part's own `PartStyle` (partPreview.ts), because the real selectors only exist in Spotify.

import type { CSSProperties, MouseEvent } from 'react';
import type { IconId } from '../engine/icons';
import { isPartId, type PartId } from '../engine/parts';
import { ROLES, type Colours } from '../engine/roles';
import { labelOn } from '../engine/contrast';
import type { FontRef, Theme, WallpaperFilter } from '../engine/theme';
import { GRAIN_MAX_ALPHA, photoFilterCss, VIGNETTE_ALPHA } from '../engine/wallpaper';
import { gradientCss, readableDim, type Gradient } from '../engine/gradient';
import type { PreviewIcons } from './iconPacks';
import { buttonStyleOf, type ButtonGroup, type ButtonLook } from '../engine/buttons';
import type { HoverLabelStyle, MenuLook } from '../engine/menus';
import { buttonPreviewStyle } from './buttonsPreview';
import { hoverLabelPreviewStyle, menuPreviewStyle } from './menuPreview';
import { previewStyle } from './partPreview';
import { BUTTONS_TEXT, TEXT, MENUS_TEXT } from './messages';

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
] as const;

/** The owner's photo behind the preview (I-004 U-04), drawn the way the renderer layers it (blur and look, darken, grain). */
export interface PreviewWallpaper {
  /** The picture as a data URI. */
  uri: string;
  blur: number;
  /** 0–0.9, the darkening the engine actually uses. */
  dim: number;
  filter: WallpaperFilter;
  /** 0–1. */
  grain: number;
}

/** Opaque grey noise, the same recipe as the renderer's film grain. */
function grainUrl(strength: number): string {
  const svg =
    "<svg xmlns='http://www.w3.org/2000/svg' width='180' height='180'><filter id='g'>" +
    "<feTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/>" +
    "<feColorMatrix type='matrix' values='0.33 0.33 0.33 0 0 0.33 0.33 0.33 0 0 0.33 0.33 0.33 0 0 0 0 0 0 1'/></filter>" +
    `<rect width='100%' height='100%' filter='url(#g)' opacity='${String(strength)}'/></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

/** What the preview needs to draw the owner's part choices. All optional: without them it shows the theme's normal look. */
export interface PreviewParts {
  parts?: Theme['parts'];
  fonts?: readonly FontRef[];
  /** The part to outline. */
  selected?: PartId | null;
  /** Called when the owner clicks a part; without it the preview is only a picture. */
  onSelect?: (id: PartId) => void;
  /** The photo wallpaper, when the design has one switched on. */
  wallpaper?: PreviewWallpaper;
  /** The owner's chosen icons, drawn in their places (a plain stand-in is drawn where none is chosen). */
  icons?: PreviewIcons;
  /** The glass look of pop-up menus (I-013); the menu is drawn see-through when it is Frosted or Tinted. */
  menus?: MenuLook;
  /** Hover labels (ADR-0026); when set, a sample label is drawn above the shuffle button. */
  hoverLabels?: HoverLabelStyle;
  /** Which groups of buttons are glass (I-016). */
  buttons?: ButtonLook;
  /** The background gradient (ADR-0024); a photo wallpaper, when given, shows instead. */
  gradient?: Gradient;
}

/**
 * The preview. With `onSelect` the owner can click any part (the part list in the inspector is the keyboard way in); without
 * it the preview is one labelled picture.
 *
 * @example
 * <SpotifyPreview colours={design.colours} parts={design.parts} fonts={design.fonts} selected="song-titles" onSelect={pick} />
 */
export function SpotifyPreview({
  colours,
  parts = {},
  fonts = [],
  selected = null,
  onSelect,
  wallpaper,
  icons = {},
  menus,
  hoverLabels,
  buttons,
  gradient,
  label = TEXT.previewLabel,
  testId = 'preview',
}: { colours: Colours; label?: string; testId?: string } & PreviewParts) {
  /** The marker, the selection outline and the part's own look for one element. */
  const part = (id: PartId) => ({
    'data-part': id,
    'data-selected': selected === id ? 'true' : undefined,
    style: previewStyle(id, parts[id], fonts),
  });

  function click(event: MouseEvent<HTMLElement>) {
    if (!onSelect || !(event.target instanceof Element)) return;
    const id = event.target.closest('[data-part]')?.getAttribute('data-part');
    if (id && isPartId(id)) onSelect(id);
  }

  /** One icon place: the owner's icon (a stencil in the surrounding colour, or the picture as it is) or a plain stand-in. */
  const icon = (id: IconId, standIn: string) => {
    const chosen = icons[id];
    return chosen ? (
      <span
        className={`sp-ico sp-ico-${chosen.mode}`}
        data-icon={id}
        data-custom={chosen.mode}
        style={{ '--ico': `url("${chosen.uri}")` } as CSSProperties}
        aria-hidden="true"
      />
    ) : (
      <span className="sp-ico" data-icon={id} aria-hidden="true">
        {standIn}
      </span>
    );
  };

  /** One button of a group: marked and drawn as glass when that group is glass. A part's own look still wins. */
  const button = (group: ButtonGroup, own?: CSSProperties, play = false) => {
    const look = buttonPreviewStyle(colours, buttons, group, play);
    const kind = buttonStyleOf(buttons, group);
    return {
      'data-glass-button': kind === 'glass' ? group : undefined,
      'data-tinted-button': kind === 'tinted' ? group : undefined,
      style: { ...look, ...own },
    };
  };

  const glass = menuPreviewStyle(colours, menus);
  const menuPart = part('context-menu');
  const root = part('everything');
  return (
    <div
      className={
        (onSelect ? 'spotify spotify-pickable' : 'spotify') + (wallpaper || gradient ? ' spotify-wallpaper' : '')
      }
      {...root}
      style={{ ...spiceVariables(colours), ...root.style }}
      role="img"
      aria-label={label}
      data-testid={testId}
      onClick={click}
    >
      {wallpaper && (
        <>
          <span
            className="sp-wall"
            aria-hidden="true"
            data-testid="preview-wallpaper"
            style={{
              backgroundImage:
                wallpaper.filter === 'duotone'
                  ? `linear-gradient(var(--spice-button), var(--spice-button)), url("${wallpaper.uri}")`
                  : wallpaper.filter === 'faded'
                    ? `radial-gradient(ellipse at center, transparent 55%, rgba(0, 0, 0, ${String(VIGNETTE_ALPHA)}) 100%), url("${wallpaper.uri}")`
                    : `url("${wallpaper.uri}")`,
              backgroundBlendMode: wallpaper.filter === 'duotone' ? 'color, normal' : 'normal',
              filter: photoFilterCss(wallpaper.filter, wallpaper.blur),
            }}
          />
          <span
            className="sp-wall-dim"
            aria-hidden="true"
            data-testid="preview-dim"
            style={{
              background: `color-mix(in srgb, var(--spice-sidebar) ${String(Math.round(wallpaper.dim * 100))}%, transparent)`,
              ...(wallpaper.grain > 0
                ? { backgroundImage: grainUrl(Math.round(wallpaper.grain * GRAIN_MAX_ALPHA * 1000) / 1000) }
                : {}),
            }}
          />
        </>
      )}
      {!wallpaper && gradient && (
        <>
          <span
            className="sp-wall"
            aria-hidden="true"
            data-testid="preview-wallpaper"
            style={{ backgroundImage: gradientCss(gradient.colours, gradient.angle) }}
          />
          <span
            className="sp-wall-dim"
            aria-hidden="true"
            data-testid="preview-dim"
            style={{
              background: `color-mix(in srgb, var(--spice-sidebar) ${String(Math.round(readableDim(colours, gradient) * 100))}%, transparent)`,
            }}
          />
        </>
      )}
      <aside className="sp-sidebar" {...part('panels')}>
        <p className="sp-lib-title">
          {icon('library', '☰')}
          Your Library
          <span className="sp-create" {...button('library')}>
            + {BUTTONS_TEXT.preview.create}
          </span>
        </p>
        <div className="sp-lib-filters">
          {BUTTONS_TEXT.preview.filters.map((filter) => (
            <span className="sp-chip" key={filter} {...part('chips')} {...button('library', part('chips').style)}>
              {filter}
            </span>
          ))}
        </div>
        {['Liked Songs', 'Late Night Mix', 'Road Trip', 'Focus Flow'].map((name, i) => (
          <div className={i === 1 ? 'sp-lib-row sp-selected' : 'sp-lib-row'} key={name}>
            <span className="sp-cover" />
            <span>
              <span className="sp-text" {...part('library-names')}>
                {name}
              </span>
              <span className="sp-subtext">Playlist</span>
            </span>
          </div>
        ))}
      </aside>
      <section className="sp-main" {...part('panels')}>
        <nav className="sp-nav" {...part('nav-bar')}>
          <span className="sp-home" {...button('top-bar')}>
            {icon('home', '⌂')}
          </span>
          <span className="sp-search" {...part('search-box')} {...button('top-bar', part('search-box').style)}>
            {icon('search', '⌕')}
            What do you want to play?
          </span>
          <span className="sp-chip" {...part('chips')}>
            All
          </span>
          <span className="sp-chip" {...part('chips')}>
            Music
          </span>
        </nav>
        <header className="sp-header">
          <span className="sp-subtext">Playlist</span>
          <span className="sp-title" {...part('big-headings')}>
            Late Night Mix
          </span>
          <span className="sp-subtext">24 songs, 1 hr 32 min</span>
        </header>
        <div className="sp-actions">
          <span className="sp-play" aria-hidden="true" {...part('play-button')}>
            {icon('play', '▶')}
          </span>
          <span className="sp-tile" {...part('tiles')}>
            <span className="sp-text" {...part('tile-titles')}>
              Liked Songs
            </span>
          </span>
        </div>
        {TRACKS.map(([title, artist, time], i) => (
          <div className={i === 0 ? 'sp-track sp-playing' : 'sp-track'} key={title}>
            <span className="sp-subtext">{i + 1}</span>
            <span>
              <span className="sp-text" {...part('song-titles')}>
                {title}
              </span>
              <span className="sp-subtext" {...part('artist-names')}>
                {artist}
              </span>
            </span>
            <span className="sp-end">
              {i === 0 ? icon('saved', '✓') : icon('heart', '♡')}
              <span className="sp-subtext" {...part('durations')}>
                {time}
              </span>
            </span>
          </div>
        ))}
        <span className="sp-shelf-title" {...part('headings')}>
          Made for you
        </span>
        <div className="sp-cards">
          {['Daily Mix 1', 'Discover Weekly', 'Release Radar'].map((name) => (
            <div className="sp-card" key={name} {...part('cards')}>
              <span className="sp-cover sp-cover-big" />
              <span className="sp-text" {...part('card-titles')}>
                {name}
              </span>
              <span className="sp-subtext">Made for you</span>
            </div>
          ))}
        </div>
        <div className="sp-extras">
          <span
            className={glass ? 'sp-menu sp-menu-glass' : 'sp-menu'}
            {...menuPart}
            style={{ ...glass, ...menuPart.style }}
            data-glass={glass ? menus?.style : undefined}
          >
            <span className="sp-text">Add to queue</span>
            {/* Shown as if the mouse were on it: Spotify paints that item in the accent colour (menus.ts, section 7e). */}
            <span className="sp-text sp-menu-hovered">Share</span>
          </span>
          <span className="sp-lyrics" {...part('lyrics')}>
            Turn the lights down low
          </span>
          <span className="sp-settings" {...part('settings-text')}>
            Show desktop notifications
          </span>
        </div>
      </section>
      <footer className="sp-player" {...part('player-bar')}>
        <span>
          <span className="sp-text" {...part('now-playing-title')}>
            Night Drive
          </span>
          <span className="sp-subtext">Neon Coast</span>
        </span>
        <span className="sp-controls" {...part('round-buttons')}>
          {hoverLabels && (
            <span className="sp-tip" data-label={hoverLabels} style={hoverLabelPreviewStyle(colours, hoverLabels)}>
              {MENUS_TEXT.labelSample}
            </span>
          )}
          <span className="sp-round" {...button('player')}>
            {icon('shuffle', '⇄')}
          </span>
          <span className="sp-round" {...button('player')}>
            {icon('previous', '⏮')}
          </span>
          <span className="sp-pause" {...button('player', undefined, true)}>
            {icon('pause', '❚❚')}
          </span>
          <span className="sp-round" {...button('player')}>
            {icon('next', '⏭')}
          </span>
          <span className="sp-round" {...button('player')}>
            {icon('repeat', '↻')}
          </span>
        </span>
        <span className="sp-right">
          {icon('lyrics', '♪')}
          {icon('queue', '≡')}
          {icon('volume', '◖)')}
          <span className="sp-progress">
            <span className="sp-progress-fill" />
          </span>
        </span>
      </footer>
    </div>
  );
}
