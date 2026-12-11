// The app's own settings (I-008 U-02): theme, text size, font. These restyle Theme Studio's window only.

import { APP_FONTS, APP_THEMES, TEXT_SIZES, type AppSettings, type TextSizeId } from '../appSettings';
import { SETTINGS_TEXT } from '../messages';

/**
 * The Settings screen. Every choice is a radio group, so the keyboard works (arrow keys) and a screen reader names it.
 *
 * @example
 * <Settings settings={settings} onChange={setSettings} />
 */
export function Settings({ settings, onChange }: { settings: AppSettings; onChange: (next: AppSettings) => void }) {
  return (
    <section className="settings" aria-labelledby="settings-title">
      <h2 id="settings-title" className="panel-title">
        {SETTINGS_TEXT.title}
      </h2>
      <p className="field-label">{SETTINGS_TEXT.intro}</p>

      <fieldset className="field">
        <legend className="field-label">{SETTINGS_TEXT.theme}</legend>
        <div className="theme-grid">
          {APP_THEMES.map((theme) => (
            <label key={theme.id} className={settings.theme === theme.id ? 'theme-card theme-card-on' : 'theme-card'}>
              <input
                type="radio"
                name="app-theme"
                checked={settings.theme === theme.id}
                onChange={() => {
                  onChange({ ...settings, theme: theme.id });
                }}
              />
              <span className="theme-swatches" aria-hidden="true">
                {[theme.colours.desk900, theme.colours.desk700, theme.colours.glow].map((colour) => (
                  <span key={colour} style={{ background: colour }} />
                ))}
              </span>
              <span className="theme-name">{theme.name}</span>
              <span className="field-label">{theme.blurb}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="field">
        <legend className="field-label">{SETTINGS_TEXT.textSize}</legend>
        <div className="well segmented">
          {(Object.keys(TEXT_SIZES) as TextSizeId[]).map((size) => (
            <label key={size} className={settings.textSize === size ? 'segment segment-on' : 'segment'}>
              <input
                type="radio"
                name="text-size"
                checked={settings.textSize === size}
                onChange={() => {
                  onChange({ ...settings, textSize: size });
                }}
              />
              {SETTINGS_TEXT.sizes[size]}
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="field">
        <legend className="field-label">{SETTINGS_TEXT.font}</legend>
        <div className="font-choices">
          {APP_FONTS.map((font) => (
            <label key={font.id} className={settings.font === font.id ? 'segment segment-on' : 'segment'}>
              <input
                type="radio"
                name="app-font"
                checked={settings.font === font.id}
                onChange={() => {
                  onChange({ ...settings, font: font.id });
                }}
              />
              <span style={{ fontFamily: font.stack }}>{font.name}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <label className="check">
        <input
          type="checkbox"
          checked={settings.welcome}
          onChange={(e) => {
            onChange({ ...settings, welcome: e.target.checked });
          }}
        />
        {SETTINGS_TEXT.welcome}
      </label>

      <label className="check">
        <input
          type="checkbox"
          checked={settings.sounds}
          onChange={(e) => {
            onChange({ ...settings, sounds: e.target.checked });
          }}
        />
        {SETTINGS_TEXT.sounds}
      </label>

      <button
        type="button"
        className="small"
        onClick={() => {
          onChange({
            theme: APP_THEMES[0].id,
            textSize: 'medium',
            font: APP_FONTS[0].id,
            welcome: true,
            sounds: true,
          });
        }}
      >
        {SETTINGS_TEXT.reset}
      </button>
    </section>
  );
}
