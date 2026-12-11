// The "Mixing desk" window (docs/explanation/visual-design.md §1), M1 scope (I-002 U-06): One colour → live preview →
// Apply. Templates and Photo are shown as coming soon. Everything the owner reads comes from messages.ts.

import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import type { Adapters, AppError, Environment, WindowControls } from '../adapters';
import { labelOn } from '../engine/contrast';
import { usedFonts } from '../engine/fonts';
import { PARTS, type PartId } from '../engine/parts';
import { enforcePartReadability } from '../engine/partStyles';
import { renderSpicetifyTheme } from '../engine/render';
import type { FontRef, PartStyle, Theme } from '../engine/theme';
import { previewFontFaces } from './fontFaces';
import { normaliseHex, oneColourDesign, START_CHOICE, withParts, type OneColourChoice } from './design';
import {
  APP_TITLE,
  ERROR_MESSAGES,
  COMPARE_TEXT,
  INSPECTOR_TEXT,
  OWNER_NAME,
  SETTINGS_TEXT,
  SPICETIFY_INSTALL_COMMAND,
  statusLines,
  TEXT,
} from './messages';
import { Compare } from './screens/Compare';
import { Inspector } from './screens/Inspector';
import { Settings } from './screens/Settings';
import { loadSettings, saveSettings, settingsVariables, type AppSettings } from './appSettings';
import { SpotifyPreview } from './SpotifyPreview';
import type { SoundPlayer } from './sounds';
import { TitleBar } from './TitleBar';
import { Welcome } from './Welcome';
import './app.css';

type Apply =
  | { state: 'idle' }
  | { state: 'applying' }
  | { state: 'done' }
  | { state: 'failed'; error: AppError }
  // The engine refused to write the design (too big for Spotify, a missing file): its message is already plain.
  | { state: 'refused'; message: string };
type EnvironmentState = { state: 'checking' } | { state: 'known'; environment: Environment } | { state: 'failed' };

/**
 * The app's root component. `adapters` is the one seam to the PC (fake in tests and in a plain browser). Create it once
 * (main.tsx): a new object on every render would re-run the environment check forever.
 *
 * @example
 * createRoot(root).render(<App adapters={adapters()} window={windowControls()} />);
 *
 * `sounds` is optional too: without it the app is silent (the unit tests).
 * `window` is optional: without it the app draws no title bar of its own (the unit tests).
 */
export function App({
  adapters,
  window: win,
  sounds,
}: {
  adapters: Adapters;
  window?: WindowControls;
  sounds?: SoundPlayer;
}) {
  const [choice, setChoice] = useState<OneColourChoice>(START_CHOICE);
  const [hexText, setHexText] = useState(START_CHOICE.seed.slice(1));
  const [environment, setEnvironment] = useState<EnvironmentState>({ state: 'checking' });
  const [apply, setApply] = useState<Apply>({ state: 'idle' });
  const [view, setView] = useState<'colour' | 'parts' | 'settings'>('colour');
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings(window.localStorage));
  // The welcome belongs to the app shell: it shows only when the window is given its own title bar (not in the small UI tests).
  const [greeting, setGreeting] = useState(true);
  const [parts, setParts] = useState<Theme['parts']>({});
  // The parts as last kept; `parts` is the change in progress (Keep change commits it, Undo drops it).
  const [kept, setKept] = useState<Theme['parts']>({});
  const [fonts, setFonts] = useState<FontRef[]>([]);
  const [fontFiles, setFontFiles] = useState<Record<string, string>>({});
  const [selected, setSelected] = useState<PartId>('song-titles');
  const [copy, setCopy] = useState<'idle' | 'copied' | 'failed'>('idle');

  // The design's timestamps are set when it is applied; the preview only needs the colours.
  const base = useMemo(() => oneColourDesign(choice, new Date(0).toISOString()), [choice]);
  const design = useMemo(() => withParts(base, parts, fonts), [base, parts, fonts]);
  // Notes about the selected part only (the engine's wording starts with the part's name).
  const current = useMemo(() => withParts(base, kept, fonts), [base, kept, fonts]);
  const original = useMemo(() => oneColourDesign(START_CHOICE, new Date(0).toISOString()), []);
  const pending = JSON.stringify(parts) !== JSON.stringify(kept);
  const partNotes = useMemo(
    () => enforcePartReadability(parts, base.colours, base.mode).notes.filter((n) => n.startsWith(PARTS[selected])),
    [parts, base, selected],
  );

  // The window needs each non-Windows font's file to draw the preview in it (Spotify gets its own copy in user.css).
  useEffect(() => {
    let live = true;
    for (const font of fonts) {
      if (font.source === 'windows' || font.file === undefined || fontFiles[font.id] !== undefined) continue;
      const { id, file } = font;
      void adapters.readAsset(file).then((result) => {
        if (live && result.ok) setFontFiles((files) => ({ ...files, [id]: result.value }));
      });
    }
    return () => {
      live = false;
    };
  }, [fonts, fontFiles, adapters]);

  function pickFont(font: FontRef) {
    setFonts((current) => (current.some((f) => f.id === font.id) ? current : [...current, font]));
    editPart({ ...parts[selected], font: font.id });
  }

  function editPart(style: PartStyle | undefined) {
    setParts((current) => {
      const rest = Object.fromEntries(Object.entries(current).filter(([id]) => id !== selected));
      return style === undefined ? rest : { ...rest, [selected]: style };
    });
    setApply({ state: 'idle' });
  }

  useEffect(() => {
    let live = true;
    void adapters.detectEnvironment().then((result) => {
      if (live) setEnvironment(result.ok ? { state: 'known', environment: result.value } : { state: 'failed' });
    });
    return () => {
      live = false;
    };
  }, [adapters]);

  // The app's own look: set on <html> so the page background follows too, and remembered for the next start.
  useEffect(() => {
    for (const [name, value] of Object.entries(settingsVariables(settings))) {
      document.documentElement.style.setProperty(name, value);
    }
    saveSettings(window.localStorage, settings);
  }, [settings]);

  // Sounds: nothing may play before the owner's first click or key press, and one Settings switch mutes everything.
  useEffect(() => {
    if (!sounds) return;
    const unlock = () => {
      sounds.unlock();
    };
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, [sounds]);
  useEffect(() => {
    sounds?.setEnabled(settings.sounds);
  }, [sounds, settings.sounds]);
  /** A small chance of a silly sound after an ordinary action. */
  const surprise = () => {
    sounds?.surprise();
  };

  const lines = environment.state === 'known' ? statusLines(environment.environment) : null;
  const ready = lines !== null && lines.every((line) => line.ready);

  function pickColour(seed: string) {
    surprise();
    setChoice((c) => ({ ...c, seed }));
    setHexText(seed.slice(1));
    setApply({ state: 'idle' });
  }

  function typeHex(text: string) {
    setHexText(text);
    const hex = normaliseHex(text);
    if (hex) pickColour(hex);
  }

  async function applyDesign() {
    sounds?.play('quack');
    setApply({ state: 'applying' });
    const now = new Date().toISOString();
    const theme = { ...design, createdAt: now, updatedAt: now };
    try {
      const files: Record<string, string> = {};
      for (const font of usedFonts(theme)) {
        if (font.source === 'windows' || font.file === undefined) continue;
        const read = await adapters.readAsset(font.file);
        if (!read.ok) {
          setApply({ state: 'failed', error: read.error });
          return;
        }
        files[font.id] = read.value;
      }
      const result = await adapters.applyTheme(theme.id, renderSpicetifyTheme(theme, { fonts: files }));
      setApply(result.ok ? { state: 'done' } : { state: 'failed', error: result.error });
    } catch (thrown) {
      if (thrown instanceof RangeError) {
        setApply({ state: 'refused', message: thrown.message });
        return;
      }
      // Adapters never throw and a one-colour design is far below the size limit, but the screen must never stay
      // stuck on "Applying…": anything unexpected becomes the plain "unknown" message.
      setApply({ state: 'failed', error: { kind: 'unknown', detail: String(thrown) } });
    }
  }

  async function copyCommand() {
    try {
      await navigator.clipboard.writeText(SPICETIFY_INSTALL_COMMAND);
      setCopy('copied');
    } catch {
      // Windows can refuse the clipboard; the command stays selectable with one click (user-select: all).
      setCopy('failed');
    }
  }

  const seedStyle = { '--seed': choice.seed, '--on-seed': labelOn(choice.seed) } as CSSProperties;
  const hexValid = normaliseHex(hexText) !== null;

  return (
    <div className={win ? 'desk desk-framed' : 'desk'} style={seedStyle}>
      {win && <TitleBar window={win} />}
      {win && greeting && settings.welcome && (
        <Welcome
          name={OWNER_NAME}
          onDone={() => {
            setGreeting(false);
          }}
        />
      )}
      <style>{previewFontFaces(fonts, fontFiles)}</style>
      <header className="strip strip-top">
        <span className="led" aria-hidden="true" />
        <h1 className="logo">{APP_TITLE}</h1>
        <nav className="sources" aria-label="Start from">
          <button type="button" className="source" disabled aria-describedby="soon">
            {TEXT.sources.templates}
          </button>
          <button
            type="button"
            className={view === 'colour' ? 'source source-active' : 'source'}
            aria-current={view === 'colour' ? 'page' : undefined}
            onClick={() => {
              setView('colour');
            }}
          >
            {TEXT.sources.colour}
          </button>
          <button type="button" className="source" disabled aria-describedby="soon">
            {TEXT.sources.photo}
          </button>
          <button
            type="button"
            className={view === 'parts' ? 'source source-active' : 'source'}
            aria-pressed={view === 'parts'}
            onClick={() => {
              setView(view === 'parts' ? 'colour' : 'parts');
            }}
          >
            {INSPECTOR_TEXT.partEditor}
          </button>
          <button
            type="button"
            className={view === 'settings' ? 'source source-active' : 'source'}
            aria-pressed={view === 'settings'}
            onClick={() => {
              setView(view === 'settings' ? 'colour' : 'settings');
            }}
          >
            {SETTINGS_TEXT.open}
          </button>
          <span id="soon" className="soon">
            {TEXT.comingSoon}
          </span>
        </nav>
      </header>

      <main className="bench">
        {view === 'parts' && (
          <Inspector
            selected={selected}
            style={parts[selected]}
            notes={partNotes}
            onSelect={setSelected}
            onChange={editPart}
            adapters={adapters}
            fonts={fonts}
            onPickFont={pickFont}
          />
        )}
        {view === 'settings' && (
          <Settings
            settings={settings}
            onChange={(next) => {
              surprise();
              setSettings(next);
            }}
          />
        )}
        <section className="panel" hidden={view !== 'colour'} aria-labelledby="colour-title">
          <h2 id="colour-title" className="panel-title">
            {TEXT.colourPanel}
          </h2>
          <label className="swatch">
            <input
              type="color"
              value={choice.seed}
              onChange={(e) => {
                pickColour(e.target.value);
              }}
              aria-label={TEXT.colourPanel}
            />
          </label>
          <label className="field">
            <span className="field-label">{TEXT.hexLabel}</span>
            <span className="well hex">
              <span aria-hidden="true">#</span>
              <input
                value={hexText}
                onChange={(e) => {
                  typeHex(e.target.value);
                }}
                maxLength={7}
                spellCheck={false}
                aria-invalid={!hexValid}
                aria-describedby={hexValid ? undefined : 'hex-error'}
              />
            </span>
          </label>
          {!hexValid && (
            <p id="hex-error" className="field-error">
              {TEXT.hexInvalid}
            </p>
          )}
          <fieldset className="field">
            <legend className="field-label">{TEXT.modeLabel}</legend>
            <div className="well segmented">
              {(['dark', 'light'] as const).map((mode) => (
                <label key={mode} className={choice.mode === mode ? 'segment segment-on' : 'segment'}>
                  <input
                    type="radio"
                    name="mode"
                    checked={choice.mode === mode}
                    onChange={() => {
                      surprise();
                      setChoice((c) => ({ ...c, mode }));
                      setApply({ state: 'idle' });
                    }}
                  />
                  {mode === 'dark' ? TEXT.dark : TEXT.light}
                </label>
              ))}
            </div>
          </fieldset>
        </section>

        <section className="stage" hidden={view === 'settings'}>
          {view === 'parts' ? (
            <div className="stage-column">
              <div className="compare-actions">
                <button
                  type="button"
                  className="small"
                  disabled={!pending}
                  onClick={() => {
                    surprise();
                    setKept(parts);
                  }}
                >
                  {COMPARE_TEXT.keep}
                </button>
                <button
                  type="button"
                  className="small"
                  disabled={!pending}
                  onClick={() => {
                    setParts(kept);
                    setApply({ state: 'idle' });
                  }}
                >
                  {COMPARE_TEXT.undo}
                </button>
                {pending && <span className="field-label">{COMPARE_TEXT.pending}</span>}
              </div>
              <Compare
                original={original}
                current={current}
                change={design}
                selected={selected}
                onSelect={setSelected}
              />
            </div>
          ) : (
            <SpotifyPreview colours={design.colours} parts={design.parts} fonts={design.fonts} />
          )}
        </section>
      </main>

      <footer className="strip strip-bottom">
        <div className="status" aria-live="polite">
          {lines === null ? (
            <span className="status-line">{environment.state === 'checking' ? TEXT.checking : TEXT.checkFailed}</span>
          ) : (
            lines.map((line) => (
              <span key={line.label} className="status-line">
                <span className={line.ready ? 'light light-ok' : 'light light-off'} aria-hidden="true" />
                {line.label}
              </span>
            ))
          )}
          {lines
            ?.filter((line) => !line.ready)
            .map((line) => (
              <span key={`${line.label}-help`} className="status-help">
                {line.help}
                {line.showInstallCommand === true && (
                  <span className="command">
                    <code>{SPICETIFY_INSTALL_COMMAND}</code>
                    <button type="button" className="small" onClick={() => void copyCommand()}>
                      {copy === 'copied' ? TEXT.copied : TEXT.copy}
                    </button>
                    {copy === 'failed' && <span className="field-error">{TEXT.copyFailed}</span>}
                  </span>
                )}
              </span>
            ))}
        </div>
        <div className="apply-area">
          <p className="apply-result" role="status">
            {apply.state === 'applying' && TEXT.applying}
            {apply.state === 'done' && TEXT.applied}
            {apply.state === 'refused' && apply.message}
            {apply.state === 'failed' &&
              `${ERROR_MESSAGES[apply.error.kind].message} ${ERROR_MESSAGES[apply.error.kind].action}`}
          </p>
          <button
            type="button"
            className="apply"
            disabled={!ready || apply.state === 'applying'}
            onClick={() => void applyDesign()}
          >
            {TEXT.apply}
          </button>
        </div>
      </footer>
    </div>
  );
}
