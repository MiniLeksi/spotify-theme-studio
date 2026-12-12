// The compare view (I-006 U-05, visual-design.md §4): the original Spotify, the design as kept so far, and the change being
// made, in one of three owner-chosen layouts. Pure view over three designs; App owns what "kept" means.

import { useState, type CSSProperties } from 'react';
import { PART_CATALOGUE, PARTS, type PartId } from '../../engine/parts';
import type { Theme } from '../../engine/theme';
import { previewIcons } from '../iconPacks';
import { COMPARE_TEXT as T } from '../messages';
import { previewStyle } from '../partPreview';
import { previewWallpaper } from '../previewWallpaper';
import { SpotifyPreview, spiceVariables, type PreviewParts } from '../SpotifyPreview';

export const COMPARE_LAYOUTS = ['closeup', 'three', 'slider'] as const;
export type CompareLayout = (typeof COMPARE_LAYOUTS)[number];

export interface CompareProps {
  /** Spotify as it comes (no part styles). */
  original: Theme;
  /** The design as kept so far. */
  current: Theme;
  /** The design with the change being made (the one the owner edits and applies). */
  change: Theme;
  /** The icon pictures that are files (asset path → data URI), so the previews can draw them. */
  iconFiles?: Readonly<Record<string, string>>;
  /** The picked photo, for designs whose wallpaper is switched on. */
  photoUri?: string;
  selected: PartId;
  onSelect: (id: PartId) => void;
}

/** One small sample of the selected part drawn from a design, so differences in the part itself are easy to see. */
export function Sample({ design, part, label }: { design: Theme; part: PartId; label: string }) {
  const spec = PART_CATALOGUE[part];
  const style: CSSProperties = previewStyle(part, design.parts[part], design.fonts);
  const surface = spec.kind === 'surface' || spec.kind === 'button';
  return (
    <figure className="sample" style={spiceVariables(design.colours)}>
      <div className="sample-stage" data-testid={`sample-${label}`}>
        {spec.kind === 'button' ? (
          <span className="sample-button" style={style}>
            ▶
          </span>
        ) : surface ? (
          <span className="sample-surface" style={{ background: `var(--spice-${spec.background})`, ...style }}>
            {PARTS[part]}
          </span>
        ) : (
          <span className="sample-text" style={style}>
            {spec.kind === 'icon' ? '⏮ ⏯ ⏭' : 'Night Drive'}
          </span>
        )}
      </div>
      <figcaption>{label}</figcaption>
    </figure>
  );
}

/**
 * @example
 * <Compare original={o} current={c} change={d} selected="song-titles" onSelect={setSelected} />
 */
export function Compare({ original, current, change, iconFiles = {}, photoUri, selected, onSelect }: CompareProps) {
  const [layout, setLayout] = useState<CompareLayout>('closeup');
  const [against, setAgainst] = useState<'original' | 'current'>('original');
  const [position, setPosition] = useState(50);

  const show = (design: Theme, extra: PreviewParts = {}) => {
    const wallpaper = previewWallpaper(design, photoUri);
    return {
      ...(wallpaper ? { wallpaper } : {}),
      colours: design.colours,
      parts: design.parts,
      fonts: design.fonts,
      icons: previewIcons(design.icons, iconFiles),
      ...(design.menus ? { menus: design.menus } : {}),
      ...(design.hoverLabels ? { hoverLabels: design.hoverLabels } : {}),
      ...(design.buttons ? { buttons: design.buttons } : {}),
      ...(design.gradient ? { gradient: design.gradient } : {}),
      selected,
      ...extra,
    };
  };
  const before = against === 'original' ? original : current;

  return (
    <div className="compare">
      <div className="compare-bar">
        <div className="well segmented" role="radiogroup" aria-label={T.layoutLabel}>
          {COMPARE_LAYOUTS.map((id) => (
            <label key={id} className={layout === id ? 'segment segment-on' : 'segment'}>
              <input
                type="radio"
                name="compare-layout"
                checked={layout === id}
                onChange={() => {
                  setLayout(id);
                }}
              />
              {T.layouts[id]}
            </label>
          ))}
        </div>
        {layout === 'slider' && (
          <div className="well segmented" role="radiogroup" aria-label={T.againstLabel}>
            {(['original', 'current'] as const).map((id) => (
              <label key={id} className={against === id ? 'segment segment-on' : 'segment'}>
                <input
                  type="radio"
                  name="compare-against"
                  checked={against === id}
                  onChange={() => {
                    setAgainst(id);
                  }}
                />
                {T.against[id]}
              </label>
            ))}
          </div>
        )}
      </div>

      {layout === 'closeup' && (
        <>
          <div className="samples" aria-label={`${T.closeUp}: ${PARTS[selected]}`} role="group">
            <Sample design={original} part={selected} label={T.original} />
            <Sample design={current} part={selected} label={T.current} />
            <Sample design={change} part={selected} label={T.change} />
          </div>
          <SpotifyPreview {...show(change, { onSelect })} />
        </>
      )}

      {layout === 'three' && (
        <div className="compare-three">
          {(
            [
              [T.original, original, 'preview-original', undefined],
              [T.current, current, 'preview-current', undefined],
              [T.change, change, 'preview', onSelect],
            ] as const
          ).map(([label, design, testId, pick]) => (
            <figure key={testId}>
              <SpotifyPreview
                {...show(design, { onSelect: pick })}
                label={`${label}: ${T.previewOf}`}
                testId={testId}
              />
              <figcaption>{label}</figcaption>
            </figure>
          ))}
        </div>
      )}

      {layout === 'slider' && (
        <div className="slider-compare">
          <div className="slider-layers" style={{ '--cut': `${String(position)}%` } as CSSProperties}>
            <SpotifyPreview {...show(change)} testId="preview" label={`${T.change}: ${T.previewOf}`} />
            <div className="slider-before" aria-hidden="true">
              <SpotifyPreview {...show(before)} testId="preview-before" label={T.original} />
            </div>
          </div>
          <label className="slider slider-handle">
            <span className="slider-name">{T.slide}</span>
            <input
              type="range"
              min={0}
              max={100}
              value={position}
              onChange={(e) => {
                setPosition(Number(e.target.value));
              }}
            />
            <span className="slider-value">
              {T.against[against]} | {T.change}
            </span>
          </label>
        </div>
      )}
    </div>
  );
}
