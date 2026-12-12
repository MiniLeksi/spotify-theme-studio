// The background gradient (ADR-0024): switch it on, pick two to four colours, the direction and how much to soften them.
// The preview beside it draws the result; the engine softens it further wherever text would be hard to read.

import {
  GRADIENT_DEFAULTS,
  GRADIENT_DIM_MAX,
  GRADIENT_MAX_COLOURS,
  GRADIENT_MIN_COLOURS,
  readableDim,
  type Gradient,
} from '../../engine/gradient';
import type { Colours } from '../../engine/roles';
import { mixColours } from '../../engine/wallpaper';
import { GRADIENT_TEXT as T } from '../messages';
import { Range } from './Photo';

/** A first gradient in the design's own colours: from the background towards the accent. */
function firstGradient(colours: Colours): Gradient {
  return {
    colours: [
      colours.main,
      mixColours(colours.main, colours.button, 0.35),
      mixColours(colours.main, colours.button, 0.7),
    ],
    ...GRADIENT_DEFAULTS,
  };
}

/**
 * @example
 * <GradientControls value={gradient} colours={design.colours} photoShowing={false} onChange={setGradient} />
 */
export function GradientControls({
  value,
  colours,
  photoShowing,
  onChange,
}: {
  /** The design's gradient; undefined is off. */
  value: Gradient | undefined;
  colours: Colours;
  /** A photo wallpaper covers the gradient. */
  photoShowing: boolean;
  onChange: (gradient: Gradient | undefined) => void;
}) {
  const softened = value !== undefined && readableDim(colours, value) > value.dim + 0.005;

  return (
    <section className="panel gradient-panel" aria-labelledby="gradient-title">
      <h2 id="gradient-title" className="panel-title">
        {T.title}
      </h2>
      <p className="field-label">{T.intro}</p>
      <fieldset className="field">
        <legend className="field-label">{T.switchLabel}</legend>
        <div className="well segmented">
          {[false, true].map((on) => (
            <label key={String(on)} className={(value !== undefined) === on ? 'segment segment-on' : 'segment'}>
              <input
                type="radio"
                name="gradient-on"
                checked={(value !== undefined) === on}
                onChange={() => {
                  onChange(on ? firstGradient(colours) : undefined);
                }}
              />
              {on ? T.on : T.off}
            </label>
          ))}
        </div>
      </fieldset>
      {value && (
        <fieldset className="field">
          <div className="gradient-colours">
            {value.colours.map((colour, i) => (
              // The position is the identity: two places may hold the same colour.
              <label key={i} className="gradient-colour">
                <input
                  type="color"
                  value={colour}
                  onChange={(event) => {
                    const next = event.target.value;
                    onChange({ ...value, colours: value.colours.map((c, at) => (at === i ? next : c)) });
                  }}
                />
                {T.colour(i + 1)}
              </label>
            ))}
          </div>
          <div className="design-actions">
            {value.colours.length < GRADIENT_MAX_COLOURS && (
              <button
                type="button"
                className="small"
                onClick={() => {
                  onChange({ ...value, colours: [...value.colours, value.colours.at(-1) ?? colours.button] });
                }}
              >
                {T.add}
              </button>
            )}
            {value.colours.length > GRADIENT_MIN_COLOURS && (
              <button
                type="button"
                className="small"
                onClick={() => {
                  onChange({ ...value, colours: value.colours.slice(0, -1) });
                }}
              >
                {T.remove}
              </button>
            )}
          </div>
          <Range
            label={T.angle}
            value={value.angle}
            min={0}
            max={360}
            unit="°"
            onChange={(angle) => {
              onChange({ ...value, angle });
            }}
          />
          <Range
            label={T.dim}
            value={Math.round(value.dim * 100)}
            min={0}
            max={Math.round(GRADIENT_DIM_MAX * 100)}
            unit=" %"
            onChange={(percent) => {
              onChange({ ...value, dim: percent / 100 });
            }}
          />
          {softened && (
            <p className="note" role="status">
              {T.softened}
            </p>
          )}
          {photoShowing && (
            <p className="note" role="status">
              {T.photoShowing}
            </p>
          )}
        </fieldset>
      )}
    </section>
  );
}
