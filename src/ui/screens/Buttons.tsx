// Glass and tinted buttons (I-016): per group of Spotify's buttons (top bar, library, player) the owner picks Solid, Glass or
// Tinted, and how see-through (and, for glass, how blurred) they are. The preview beside it draws the result.

import {
  BUTTON_DEFAULTS,
  BUTTON_GROUPS,
  BUTTON_STYLES,
  buttonStyleOf,
  type ButtonGroup,
  type ButtonLook,
  type ButtonStyle,
} from '../../engine/buttons';
import { MENU_BLUR_MAX, MENU_CLARITY_MAX, readableClarity } from '../../engine/menus';
import type { Colours } from '../../engine/roles';
import { BUTTONS_TEXT as T } from '../messages';
import { Range } from './Photo';

/**
 * @example
 * <Buttons look={buttons} colours={design.colours} onChange={setButtons} />
 */
export function Buttons({
  look,
  colours,
  onChange,
}: {
  /** The design's button look; undefined is all Solid. */
  look: ButtonLook | undefined;
  colours: Colours;
  onChange: (look: ButtonLook | undefined) => void;
}) {
  // The look when at least one group is not solid.
  const set = look && BUTTON_GROUPS.some((g) => buttonStyleOf(look, g) !== 'solid') ? look : undefined;
  const anyGlass = (set?.glass.length ?? 0) > 0;
  // Words sit on the see-through colour of the top bar and library buttons, so those are what the readable limit can hold back.
  const raised =
    set !== undefined &&
    BUTTON_GROUPS.some((g) => {
      const style = buttonStyleOf(set, g);
      if (g === 'player' || style === 'solid') return false;
      const asLook = { style: style === 'glass' ? 'frosted' : 'tinted', clarity: set.clarity, blur: set.blur } as const;
      return readableClarity(colours, asLook) < set.clarity - 0.005;
    });

  function pick(group: ButtonGroup, style: ButtonStyle) {
    const groups = (kind: ButtonStyle) =>
      BUTTON_GROUPS.filter((g) => (g === group ? style : buttonStyleOf(set, g)) === kind);
    const glass = groups('glass');
    const tinted = groups('tinted');
    if (glass.length === 0 && tinted.length === 0) {
      onChange(undefined);
      return;
    }
    const strengths = set ? { clarity: set.clarity, blur: set.blur } : BUTTON_DEFAULTS;
    onChange({ ...strengths, glass, ...(tinted.length > 0 ? { tinted } : {}) });
  }

  return (
    <section className="panel buttons-panel" aria-labelledby="buttons-title">
      <h2 id="buttons-title" className="panel-title">
        {T.title}
      </h2>
      <p className="field-label">{T.intro}</p>
      {BUTTON_GROUPS.map((group) => {
        const chosen = buttonStyleOf(set, group);
        return (
          <fieldset className="field" key={group}>
            <legend className="field-label">{T.groups[group]}</legend>
            <div className="well segmented">
              {BUTTON_STYLES.map((style) => (
                <label key={style} className={chosen === style ? 'segment segment-on' : 'segment'}>
                  <input
                    type="radio"
                    name={`buttons-${group}`}
                    checked={chosen === style}
                    onChange={() => {
                      pick(group, style);
                    }}
                  />
                  {T.styles[style]}
                </label>
              ))}
            </div>
          </fieldset>
        );
      })}
      {set && (
        <fieldset className="field">
          <Range
            label={T.clarity}
            value={Math.round(set.clarity * 100)}
            min={0}
            max={Math.round(MENU_CLARITY_MAX * 100)}
            unit=" %"
            onChange={(percent) => {
              onChange({ ...set, clarity: percent / 100 });
            }}
          />
          {anyGlass && (
            <Range
              label={T.blur}
              value={set.blur}
              min={0}
              max={MENU_BLUR_MAX}
              unit=" px"
              onChange={(blur) => {
                onChange({ ...set, blur });
              }}
            />
          )}
          {raised && (
            <p className="note" role="status">
              {T.raised}
            </p>
          )}
        </fieldset>
      )}
    </section>
  );
}
