// Glass buttons (I-016): per group of Spotify's buttons (top bar, library, player) the owner picks Solid or Glass, and how
// see-through and blurred the glass is. The preview beside it draws the result.

import { BUTTON_DEFAULTS, BUTTON_GROUPS, type ButtonGroup, type ButtonLook } from '../../engine/buttons';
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
  const glass = look && look.glass.length > 0 ? look : undefined;
  const raised =
    glass !== undefined &&
    glass.glass.some((g) => g !== 'player') &&
    readableClarity(colours, { style: 'frosted', clarity: glass.clarity, blur: glass.blur }) < glass.clarity - 0.005;

  function pick(group: ButtonGroup, on: boolean) {
    const chosen = BUTTON_GROUPS.filter((g) => (g === group ? on : (glass?.glass.includes(g) ?? false)));
    if (chosen.length === 0) onChange(undefined);
    else
      onChange({ ...BUTTON_DEFAULTS, ...(glass ? { clarity: glass.clarity, blur: glass.blur } : {}), glass: chosen });
  }

  return (
    <section className="panel buttons-panel" aria-labelledby="buttons-title">
      <h2 id="buttons-title" className="panel-title">
        {T.title}
      </h2>
      <p className="field-label">{T.intro}</p>
      {BUTTON_GROUPS.map((group) => {
        const on = glass?.glass.includes(group) ?? false;
        return (
          <fieldset className="field" key={group}>
            <legend className="field-label">{T.groups[group]}</legend>
            <div className="well segmented">
              {([false, true] as const).map((asGlass) => (
                <label key={String(asGlass)} className={on === asGlass ? 'segment segment-on' : 'segment'}>
                  <input
                    type="radio"
                    name={`buttons-${group}`}
                    checked={on === asGlass}
                    onChange={() => {
                      pick(group, asGlass);
                    }}
                  />
                  {asGlass ? T.styles.glass : T.styles.solid}
                </label>
              ))}
            </div>
          </fieldset>
        );
      })}
      {glass && (
        <fieldset className="field">
          <Range
            label={T.clarity}
            value={Math.round(glass.clarity * 100)}
            min={0}
            max={Math.round(MENU_CLARITY_MAX * 100)}
            unit=" %"
            onChange={(percent) => {
              onChange({ ...glass, clarity: percent / 100 });
            }}
          />
          <Range
            label={T.blur}
            value={glass.blur}
            min={0}
            max={MENU_BLUR_MAX}
            unit=" px"
            onChange={(blur) => {
              onChange({ ...glass, blur });
            }}
          />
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
