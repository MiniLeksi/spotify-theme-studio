// The app's own settings (I-008 U-02): theme, text size, font. These restyle Morphfy JS Atelier's window only.
// Each setting is its own panel (a card with a title), and the choices inside a panel stand one under the other
// (owner, 2026-12-12, I-015 U-07). The app themes are the exception: two columns, so all show without scrolling, and
// Text size sits above Welcome and sounds (owner, 2026-12-12, later).

import {
  APP_FONTS,
  APP_THEMES,
  CALL_ME_MAX,
  DEFAULT_SETTINGS,
  TEXT_SIZES,
  type AppSettings,
  type TextSizeId,
} from '../appSettings';
import { DEFAULT_PANEL_WIDTH, stepZoom, ZOOM_STEPS, zoomPercent } from '../zoom';
import { ERROR_MESSAGES, SETTINGS_TEXT } from '../messages';
import type { AppErrorKind } from '../../adapters/types';
import { gradientCss } from '../../engine/gradient';

/** What the "Button in Spotify" panel shows and does. */
export interface SpotifyButtonState {
  /** Whether the button is in Spotify. */
  added: boolean;
  /** Spotify is being restarted. */
  busy: boolean;
  /** Why the last try failed. */
  problem: AppErrorKind | undefined;
  /** False while Spotify or Spicetify is not ready. */
  ready: boolean;
  onChange: (add: boolean) => void;
}

/**
 * The Settings screen: one panel per setting. Every choice is a radio group, so the keyboard works (arrow keys) and a screen reader names it.
 *
 * @example
 * <Settings settings={settings} onChange={setSettings} spotifyButton={spotifyButton} />
 */
export function Settings({
  settings,
  onChange,
  spotifyButton,
}: {
  settings: AppSettings;
  onChange: (next: AppSettings) => void;
  spotifyButton: SpotifyButtonState;
}) {
  return (
    <section className="settings" aria-labelledby="settings-title">
      <h2 id="settings-title" className="panel-title">
        {SETTINGS_TEXT.title}
      </h2>
      <p className="field-label settings-intro">{SETTINGS_TEXT.intro}</p>

      <div className="settings-panels">
        <fieldset className="field setting-panel theme-panel">
          <legend className="setting-title">{SETTINGS_TEXT.theme}</legend>
          <div className="theme-grid setting-options">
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
                  {[
                    theme.gradient ? gradientCss(theme.gradient, 90) : theme.colours.desk900,
                    theme.colours.desk700,
                    theme.colours.glow,
                  ].map((colour) => (
                    <span key={colour} style={{ background: colour }} />
                  ))}
                </span>
                <span className="theme-name">{theme.name}</span>
                <span className="field-label">{theme.blurb}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className="settings-stack">
          <fieldset className="field setting-panel">
            <legend className="setting-title">{SETTINGS_TEXT.textSize}</legend>
            <div className="well segmented setting-options">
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

          <fieldset className="field setting-panel">
            <legend className="setting-title">{SETTINGS_TEXT.extras}</legend>
            <div className="setting-options">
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

              <label className="call-me">
                <span className="field-label">{SETTINGS_TEXT.callMe}</span>
                <input
                  type="text"
                  value={settings.callMe}
                  maxLength={CALL_ME_MAX}
                  onChange={(e) => {
                    onChange({ ...settings, callMe: e.target.value });
                  }}
                />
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
            </div>
          </fieldset>
        </div>

        <div className="settings-stack">
          <fieldset className="field zoom-field setting-panel">
            <legend className="setting-title">{SETTINGS_TEXT.zoom}</legend>
            <div className="setting-options">
              <p className="field-label">{SETTINGS_TEXT.zoomHint}</p>
              <div className="zoom-row">
                <button
                  type="button"
                  className="small"
                  aria-label={SETTINGS_TEXT.zoomOut}
                  disabled={settings.zoom <= ZOOM_STEPS[0]}
                  onClick={() => {
                    onChange({ ...settings, zoom: stepZoom(settings.zoom, -1) });
                  }}
                >
                  −
                </button>
                <output className="zoom-value" aria-live="polite">
                  {zoomPercent(settings.zoom)}
                </output>
                <button
                  type="button"
                  className="small"
                  aria-label={SETTINGS_TEXT.zoomIn}
                  disabled={settings.zoom >= (ZOOM_STEPS[ZOOM_STEPS.length - 1] ?? 3)}
                  onClick={() => {
                    onChange({ ...settings, zoom: stepZoom(settings.zoom, 1) });
                  }}
                >
                  +
                </button>
                <button
                  type="button"
                  className="small"
                  disabled={settings.zoom === 1}
                  onClick={() => {
                    onChange({ ...settings, zoom: 1 });
                  }}
                >
                  {SETTINGS_TEXT.zoomReset}
                </button>
              </div>
              <button
                type="button"
                className="small"
                disabled={settings.panelWidth === DEFAULT_PANEL_WIDTH}
                onClick={() => {
                  onChange({ ...settings, panelWidth: DEFAULT_PANEL_WIDTH });
                }}
              >
                {SETTINGS_TEXT.panelReset}
              </button>
            </div>
          </fieldset>

          <fieldset className="field setting-panel">
            <legend className="setting-title">{SETTINGS_TEXT.button}</legend>
            <div className="setting-options">
              <p className="field-label">{SETTINGS_TEXT.buttonHint}</p>
              <button
                type="button"
                className="small"
                disabled={spotifyButton.busy || !spotifyButton.ready}
                onClick={() => {
                  spotifyButton.onChange(!spotifyButton.added);
                }}
              >
                {spotifyButton.added ? SETTINGS_TEXT.buttonRemove : SETTINGS_TEXT.buttonAdd}
              </button>
              <p className="field-label" role="status">
                {spotifyButton.busy ? SETTINGS_TEXT.buttonWorking : spotifyButton.added ? SETTINGS_TEXT.buttonOn : ''}
              </p>
              {spotifyButton.problem !== undefined && (
                <p className="field-error" role="alert">
                  {ERROR_MESSAGES[spotifyButton.problem].message} {ERROR_MESSAGES[spotifyButton.problem].action}
                </p>
              )}
            </div>
          </fieldset>
        </div>

        <fieldset className="field setting-panel">
          <legend className="setting-title">{SETTINGS_TEXT.font}</legend>
          <div className="font-choices setting-options">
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
      </div>

      <button
        type="button"
        className="small settings-reset"
        onClick={() => {
          // The name is who they are, not how the app looks: going back to the original look keeps it.
          onChange({ ...DEFAULT_SETTINGS, callMe: settings.callMe });
        }}
      >
        {SETTINGS_TEXT.reset}
      </button>
    </section>
  );
}
