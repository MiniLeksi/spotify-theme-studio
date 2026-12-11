// The Photo screen (I-004 U-03, U-04): choose or drop a picture, see its colours and pick the accent, and optionally show
// the picture behind Spotify with blur, darkening, a look and film grain. Pure view: App owns the state and the engine calls.

import { useState, type DragEvent } from 'react';
import type { Mode } from '../../engine/contrast';
import type { Swatch } from '../../engine/extract';
import { WALLPAPER_FILTERS } from '../../engine/theme';
import type { WallpaperLook } from '../../engine/wallpaper';
import type { LoadedPhoto, PhotoProblem, PhotoSettings } from '../photo';
import { PHOTO_TEXT as T, TEXT } from '../messages';

export interface PhotoScreenProps {
  photo: LoadedPhoto | undefined;
  swatches: readonly Swatch[];
  /** The swatch the design really uses (the engine's pick unless the owner clicked one). */
  accentIndex: number;
  mode: Mode;
  settings: PhotoSettings;
  /** The darkening the engine actually uses (never below the owner's value). */
  dim: number;
  /** Plain-language readability notes from the engine. */
  notes: readonly string[];
  problem: PhotoProblem | undefined;
  busy: boolean;
  onFile: (file: File) => void;
  onAccent: (index: number) => void;
  onMode: (mode: Mode) => void;
  onWallpaperOn: (on: boolean) => void;
  onLook: (patch: Partial<WallpaperLook>) => void;
}

export function Range(props: {
  label: string;
  value: number;
  min: number;
  max: number;
  unit: string;
  onChange: (v: number) => void;
}) {
  return (
    <label className="slider slider-row">
      <span className="slider-name">{props.label}</span>
      <input
        type="range"
        min={props.min}
        max={props.max}
        value={props.value}
        aria-valuetext={`${String(props.value)}${props.unit}`}
        onChange={(e) => {
          props.onChange(Number(e.target.value));
        }}
      />
      <span className="slider-value" aria-hidden="true">
        {props.value}
        {props.unit}
      </span>
    </label>
  );
}

/**
 * @example
 * <PhotoScreen photo={photo} swatches={swatches} accentIndex={2} mode="dark" … onFile={(f) => void load(f)} />
 */
export function PhotoScreen(p: PhotoScreenProps) {
  const [over, setOver] = useState(false);
  const drop = (event: DragEvent<HTMLElement>) => {
    event.preventDefault();
    setOver(false);
    const file = event.dataTransfer.files[0];
    if (file) p.onFile(file);
  };
  return (
    <section className="panel photo-panel" hidden={false} aria-labelledby="photo-title">
      <h2 id="photo-title" className="panel-title">
        {T.title}
      </h2>
      <p className="field-label">{T.intro}</p>
      <label
        className={over ? 'dropzone dropzone-over' : 'dropzone'}
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => {
          setOver(false);
        }}
        onDrop={drop}
      >
        <input
          type="file"
          className="dropzone-input"
          accept="image/jpeg,image/png,image/webp"
          aria-label={T.inputLabel}
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) p.onFile(file);
            e.target.value = '';
          }}
        />
        {p.photo ? (
          <img className="dropzone-thumb" src={p.photo.dataUri} alt={T.previewLabel} />
        ) : (
          <span className="dropzone-text">{T.drop}</span>
        )}
        <span className="field-label">{T.dropHint}</span>
      </label>
      {p.busy && (
        <p className="note" role="status">
          {T.reading}
        </p>
      )}
      {p.problem && (
        <p className="field-error" role="alert">
          {T.problems[p.problem]}
        </p>
      )}

      {p.photo && (
        <>
          <fieldset className="field">
            <legend className="field-label">{T.swatchesLabel}</legend>
            <p className="field-label">{T.swatchesHint}</p>
            <ul className="swatch-row">
              {p.swatches.map((s, i) => (
                <li key={s.hex + String(i)}>
                  <button
                    type="button"
                    className="colour-chip photo-swatch"
                    aria-label={T.swatch(s.hex)}
                    aria-pressed={i === p.accentIndex}
                    style={{ background: s.hex }}
                    onClick={() => {
                      p.onAccent(i);
                    }}
                  />
                </li>
              ))}
            </ul>
          </fieldset>

          <fieldset className="field">
            <legend className="field-label">{T.modeLabel}</legend>
            <div className="well segmented">
              {(['dark', 'light'] as const).map((mode) => (
                <label key={mode} className={p.mode === mode ? 'segment segment-on' : 'segment'}>
                  <input
                    type="radio"
                    name="photo-mode"
                    checked={p.mode === mode}
                    onChange={() => {
                      p.onMode(mode);
                    }}
                  />
                  {mode === 'dark' ? TEXT.dark : TEXT.light}
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset className="field">
            <legend className="field-label">{T.wallpaperLabel}</legend>
            <label className="check">
              <input
                type="checkbox"
                checked={p.settings.wallpaperOn}
                onChange={(e) => {
                  p.onWallpaperOn(e.target.checked);
                }}
              />
              {T.wallpaperOn}
            </label>
            {p.settings.wallpaperOn && (
              <>
                <Range
                  label={T.blur}
                  value={p.settings.look.blur}
                  min={0}
                  max={64}
                  unit=" px"
                  onChange={(blur) => {
                    p.onLook({ blur });
                  }}
                />
                <Range
                  label={T.darken}
                  value={Math.round(p.dim * 100)}
                  min={0}
                  max={90}
                  unit=" %"
                  onChange={(percent) => {
                    p.onLook({ dim: percent / 100 });
                  }}
                />
                <div className="well segmented segmented-wrap" role="radiogroup" aria-label={T.filterLabel}>
                  {WALLPAPER_FILTERS.map((filter) => (
                    <label
                      key={filter}
                      className={p.settings.look.filter === filter ? 'segment segment-on' : 'segment'}
                    >
                      <input
                        type="radio"
                        name="photo-filter"
                        checked={p.settings.look.filter === filter}
                        onChange={() => {
                          p.onLook({ filter });
                        }}
                      />
                      {T.filters[filter]}
                    </label>
                  ))}
                </div>
                <Range
                  label={T.grain}
                  value={Math.round(p.settings.look.grain * 100)}
                  min={0}
                  max={100}
                  unit=" %"
                  onChange={(percent) => {
                    p.onLook({ grain: percent / 100 });
                  }}
                />
                {p.notes.map((note) => (
                  <p key={note} className="note" role="status">
                    {note}
                  </p>
                ))}
              </>
            )}
          </fieldset>
        </>
      )}
    </section>
  );
}
