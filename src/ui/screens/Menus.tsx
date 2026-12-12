// Glass menus (I-013): the owner picks how Spotify's pop-up menus (the three dots, right-click menus) look: Normal, Frosted
// glass or Tinted, and how see-through and (for frosted) how blurred. The preview beside it draws the result.

import {
  MENU_BLUR_MAX,
  MENU_CLARITY_MAX,
  MENU_DEFAULTS,
  readableClarity,
  HOVER_LABEL_STYLES,
  type HoverLabelStyle,
  type MenuLook,
  type MenuStyle,
} from '../../engine/menus';
import type { Colours } from '../../engine/roles';
import { MENUS_TEXT as T } from '../messages';
import { Range } from './Photo';

const STYLES: readonly MenuStyle[] = ['normal', 'frosted', 'tinted'];

/**
 * @example
 * <Menus look={menus} colours={design.colours} onChange={setMenus} />
 */
export function Menus({
  look,
  colours,
  onChange,
  labels,
  onLabelsChange,
}: {
  /** The design's menu look; undefined is Normal. */
  look: MenuLook | undefined;
  colours: Colours;
  onChange: (look: MenuLook | undefined) => void;
  /** The hover labels' look; undefined is Spotify's own. */
  labels: HoverLabelStyle | undefined;
  onLabelsChange: (labels: HoverLabelStyle | undefined) => void;
}) {
  const style = look?.style ?? 'normal';
  const glass = look && look.style !== 'normal' ? look : undefined;
  const raised = glass !== undefined && readableClarity(colours, glass) < glass.clarity - 0.005;

  function pick(next: MenuStyle) {
    if (next === 'normal') onChange(undefined);
    else onChange({ style: next, ...(glass ? { clarity: glass.clarity, blur: glass.blur } : MENU_DEFAULTS[next]) });
  }

  return (
    <section className="panel menus-panel" aria-labelledby="menus-title">
      <h2 id="menus-title" className="panel-title">
        {T.title}
      </h2>
      <p className="field-label">{T.intro}</p>
      <fieldset className="field">
        <legend className="field-label">{T.styleLabel}</legend>
        <div className="well segmented segmented-wrap">
          {STYLES.map((id) => (
            <label key={id} className={style === id ? 'segment segment-on' : 'segment'}>
              <input
                type="radio"
                name="menu-style"
                checked={style === id}
                onChange={() => {
                  pick(id);
                }}
              />
              {T.styles[id]}
            </label>
          ))}
        </div>
        <p className="field-label">{T.hints[style]}</p>
      </fieldset>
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
          {glass.style === 'frosted' && (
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
          )}
          {raised && (
            <p className="note" role="status">
              {T.raised}
            </p>
          )}
        </fieldset>
      )}
      <fieldset className="field">
        <legend className="field-label">{T.labelsLabel}</legend>
        <div className="well segmented segmented-wrap">
          {(['normal', ...HOVER_LABEL_STYLES] as const).map((id) => (
            <label key={id} className={(labels ?? 'normal') === id ? 'segment segment-on' : 'segment'}>
              <input
                type="radio"
                name="hover-labels"
                checked={(labels ?? 'normal') === id}
                onChange={() => {
                  onLabelsChange(id === 'normal' ? undefined : id);
                }}
              />
              {T.labelStyles[id]}
            </label>
          ))}
        </div>
        <p className="field-label">{T.labelHints[labels ?? 'normal']}</p>
      </fieldset>
    </section>
  );
}
