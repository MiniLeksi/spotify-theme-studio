// The part inspector (I-006 U-03): a list of every part and, for the selected one, only the controls it allows.
// Pure view: it reports a new `PartStyle` (or `undefined` to reset) and App decides what happens (readability, preview).

import type { ReactNode } from 'react';
import { PART_CATALOGUE, PART_IDS, PARTS, type PartId, type PartProperty } from '../../engine/parts';
import type { Adapters } from '../../adapters';
import type { BorderStyle, FontRef, PartStyle } from '../../engine/theme';
import { FontPicker } from './FontPicker';
import { FONT_TEXT, INSPECTOR_TEXT as T } from '../messages';

export interface InspectorProps {
  selected: PartId;
  style: PartStyle | undefined;
  /** Plain-language readability notes about this part (from the engine). */
  notes: string[];
  onSelect: (id: PartId) => void;
  onChange: (style: PartStyle | undefined) => void;
  adapters: Adapters;
  /** The design's fonts (a part's `font` is the id of one of them). */
  fonts: readonly FontRef[];
  /** The owner picked a font for this part; the caller adds it to the design and sets the part's font. */
  onPickFont: (font: FontRef) => void;
  /** Extra controls under the part's own (the mixing tools, I-003 U-04). */
  extra?: ReactNode;
  /** Font families the owner starred, and how to star or un-star one (I-009 U-03). */
  favouriteFonts: readonly string[];
  onToggleFavouriteFont: (family: string) => void;
}

/** A starting point for a control the owner switches on, so it shows something sensible at once. */
const START = {
  size: 16,
  weight: 600,
  radius: 8,
  spacing: 8,
  border: { width: 1, colour: '#ffffff', style: 'solid' as BorderStyle },
  shadow: { x: 0, y: 2, blur: 8, colour: '#000000', opacity: 0.5 },
  glow: { blur: 12, colour: '#ffffff', opacity: 0.6 },
};

function Row({
  label,
  set,
  onReset,
  children,
}: {
  label: string;
  set: boolean;
  onReset: () => void;
  children: ReactNode;
}) {
  return (
    <div className="field">
      <span className="field-label">
        {label}
        {set && (
          <button type="button" className="small reset" onClick={onReset} aria-label={`${T.useDefault}: ${label}`}>
            {T.useDefault}
          </button>
        )}
      </span>
      {children}
    </div>
  );
}

function Slider(props: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (v: number) => void;
  named?: boolean;
}) {
  return (
    <label className="slider">
      <span className={props.named === true ? 'slider-name' : 'slider-name sr-only'}>{props.label}</span>
      <input
        type="range"
        min={props.min}
        max={props.max}
        step={props.step ?? 1}
        value={props.value}
        onChange={(e) => {
          props.onChange(Number(e.target.value));
        }}
      />
      <span className="slider-value">{props.value}</span>
    </label>
  );
}

function ColourInput({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="colour-input">
      <span className="slider-name">{label}</span>
      <input
        type="color"
        value={value}
        onChange={(e) => {
          onChange(e.target.value);
        }}
      />
    </label>
  );
}

/**
 * The inspector for one part.
 *
 * @example
 * <Inspector selected="song-titles" style={parts['song-titles']} notes={[]} onSelect={pick} onChange={edit} />
 */
export function Inspector({
  selected,
  style,
  notes,
  onSelect,
  onChange,
  adapters,
  fonts,
  onPickFont,
  extra,
  favouriteFonts,
  onToggleFavouriteFont,
}: InspectorProps) {
  const spec = PART_CATALOGUE[selected];
  const allows = (p: PartProperty) => spec.allows.includes(p);
  const current: PartStyle = style ?? {};
  const edit = (patch: Partial<PartStyle>) => {
    onChange({ ...current, ...patch, off: undefined });
  };
  const clear = (key: keyof PartStyle) => {
    const rest: PartStyle = Object.fromEntries(
      Object.entries(current).filter(([k, v]) => k !== key && v !== undefined),
    );
    onChange(Object.keys(rest).length === 0 ? undefined : rest);
  };
  const { border, shadow, glow } = current;
  const colourStart = spec.kind === 'surface' ? '#333333' : '#ffffff';

  return (
    <section className="inspector" aria-labelledby="inspector-title">
      <h2 id="inspector-title" className="panel-title">
        {T.title}
      </h2>
      <fieldset className="part-list">
        <legend className="field-label">{T.partList}</legend>
        {PART_IDS.map((id) => (
          <label key={id} className={id === selected ? 'part part-on' : 'part'}>
            <input
              type="radio"
              name="part"
              checked={id === selected}
              onChange={() => {
                onSelect(id);
              }}
            />
            {PARTS[id]}
          </label>
        ))}
      </fieldset>

      <div className="controls" aria-label={`${T.controlsFor} ${PARTS[selected]}`} role="group">
        <h3 className="controls-title">{PARTS[selected]}</h3>
        {allows('font') && (
          <Row
            label={FONT_TEXT.font}
            set={current.font !== undefined}
            onReset={() => {
              clear('font');
            }}
          >
            <FontPicker
              adapters={adapters}
              current={fonts.find((f) => f.id === current.font)}
              onPick={onPickFont}
              favourites={favouriteFonts}
              onToggleFavourite={onToggleFavouriteFont}
            />
          </Row>
        )}
        {allows('size') && (
          <Row
            label={T.size}
            set={current.size !== undefined}
            onReset={() => {
              clear('size');
            }}
          >
            <Slider
              label={T.size}
              value={current.size ?? START.size}
              min={6}
              max={120}
              onChange={(size) => {
                edit({ size });
              }}
            />
          </Row>
        )}
        {allows('weight') && (
          <Row
            label={T.weight}
            set={current.weight !== undefined}
            onReset={() => {
              clear('weight');
            }}
          >
            <Slider
              label={T.weight}
              value={current.weight ?? START.weight}
              min={100}
              max={900}
              step={100}
              onChange={(weight) => {
                edit({ weight });
              }}
            />
          </Row>
        )}
        {allows('colour') && (
          <Row
            label={T.colour}
            set={current.colour !== undefined}
            onReset={() => {
              clear('colour');
            }}
          >
            <ColourInput
              label={T.colour}
              value={current.colour ?? colourStart}
              onChange={(colour) => {
                edit({ colour });
              }}
            />
          </Row>
        )}
        {allows('radius') && (
          <Row
            label={T.radius}
            set={current.radius !== undefined}
            onReset={() => {
              clear('radius');
            }}
          >
            <Slider
              label={T.radius}
              value={Math.min(current.radius ?? START.radius, 48)}
              min={0}
              max={48}
              onChange={(radius) => {
                edit({ radius });
              }}
            />
            <button
              type="button"
              className="small"
              onClick={() => {
                edit({ radius: 999 });
              }}
            >
              {T.pill}
            </button>
          </Row>
        )}
        {allows('spacing') && (
          <Row
            label={T.spacing}
            set={current.spacing !== undefined}
            onReset={() => {
              clear('spacing');
            }}
          >
            <Slider
              label={T.spacing}
              value={current.spacing ?? START.spacing}
              min={0}
              max={64}
              onChange={(spacing) => {
                edit({ spacing });
              }}
            />
          </Row>
        )}
        {allows('border') && (
          <Row
            label={T.border}
            set={current.border !== undefined}
            onReset={() => {
              clear('border');
            }}
          >
            {border ? (
              <>
                <Slider
                  named
                  label={T.width}
                  value={border.width}
                  min={0}
                  max={8}
                  onChange={(width) => {
                    edit({ border: { ...border, width } });
                  }}
                />
                <ColourInput
                  label={T.colour}
                  value={border.colour}
                  onChange={(colour) => {
                    edit({ border: { ...border, colour } });
                  }}
                />
                <select
                  aria-label={T.lineStyle}
                  value={border.style}
                  onChange={(e) => {
                    edit({ border: { ...border, style: e.target.value as BorderStyle } });
                  }}
                >
                  <option value="solid">{T.solid}</option>
                  <option value="dashed">{T.dashed}</option>
                  <option value="dotted">{T.dotted}</option>
                </select>
              </>
            ) : (
              <button
                type="button"
                className="small"
                onClick={() => {
                  edit({ border: START.border });
                }}
              >
                {T.addBorder}
              </button>
            )}
          </Row>
        )}
        {allows('shadow') && (
          <Row
            label={T.shadow}
            set={current.shadow !== undefined}
            onReset={() => {
              clear('shadow');
            }}
          >
            {shadow ? (
              <>
                <Slider
                  named
                  label={T.blur}
                  value={shadow.blur}
                  min={0}
                  max={40}
                  onChange={(blur) => {
                    edit({ shadow: { ...shadow, blur } });
                  }}
                />
                <Slider
                  named
                  label={T.down}
                  value={shadow.y}
                  min={-20}
                  max={20}
                  onChange={(y) => {
                    edit({ shadow: { ...shadow, y } });
                  }}
                />
                <Slider
                  named
                  label={T.strength}
                  value={shadow.opacity}
                  min={0}
                  max={1}
                  step={0.05}
                  onChange={(opacity) => {
                    edit({ shadow: { ...shadow, opacity } });
                  }}
                />
              </>
            ) : (
              <button
                type="button"
                className="small"
                onClick={() => {
                  edit({ shadow: START.shadow });
                }}
              >
                {T.addShadow}
              </button>
            )}
          </Row>
        )}
        {allows('glow') && (
          <Row
            label={T.glow}
            set={current.glow !== undefined}
            onReset={() => {
              clear('glow');
            }}
          >
            {glow ? (
              <>
                <Slider
                  named
                  label={T.blur}
                  value={glow.blur}
                  min={0}
                  max={40}
                  onChange={(blur) => {
                    edit({ glow: { ...glow, blur } });
                  }}
                />
                <ColourInput
                  label={T.colour}
                  value={glow.colour}
                  onChange={(colour) => {
                    edit({ glow: { ...glow, colour } });
                  }}
                />
                <Slider
                  named
                  label={T.strength}
                  value={glow.opacity}
                  min={0}
                  max={1}
                  step={0.05}
                  onChange={(opacity) => {
                    edit({ glow: { ...glow, opacity } });
                  }}
                />
              </>
            ) : (
              <button
                type="button"
                className="small"
                onClick={() => {
                  edit({ glow: START.glow });
                }}
              >
                {T.addGlow}
              </button>
            )}
          </Row>
        )}
        <label className="force">
          <input
            type="checkbox"
            checked={current.force === true}
            onChange={(e) => {
              if (e.target.checked) edit({ force: true });
              else clear('force');
            }}
          />
          <span>
            {T.force}
            <span className="force-hint">{T.forceHint}</span>
          </span>
        </label>
        {extra}
        {notes.map((note) => (
          <p key={note} className="note" role="status">
            {note}
          </p>
        ))}
        <button
          type="button"
          className="small"
          disabled={style === undefined}
          onClick={() => {
            onChange(undefined);
          }}
        >
          {T.resetPart}
        </button>
      </div>
    </section>
  );
}
