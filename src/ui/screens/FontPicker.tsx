// Choosing a font for a part (I-006 U-04): the 20 built-in fonts, the fonts Windows has, and a Google Fonts search.
// Talks to the PC only through `adapters`. Picking returns a `FontRef` for the design; the caller stores it.

import { useEffect, useState } from 'react';
import type { Adapters, AppError, GoogleFontHit } from '../../adapters';
import { BUNDLED_FONTS } from '../../engine/fonts';
import type { FontRef } from '../../engine/theme';
import { ERROR_MESSAGES, FAV_TEXT as V, FONT_TEXT as T } from '../messages';
import { Star } from './Star';

type Tab = 'bundled' | 'windows' | 'google';

const slug = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

/** A built-in font as a design font. */
export function bundledFontRef(id: string): FontRef | undefined {
  const font = BUNDLED_FONTS.find((f) => f.id === id);
  return font && { id: font.id, family: font.family, source: 'bundled', file: font.file, weights: font.weights };
}

/** A Windows font as a design font (used by name, never copied). */
export function windowsFontRef(family: string): FontRef {
  return { id: `win-${slug(family)}`, family, source: 'windows', weights: [400, 700] };
}

const say = (error: AppError) => `${ERROR_MESSAGES[error.kind].message} ${ERROR_MESSAGES[error.kind].action}`;

export interface FontPickerProps {
  adapters: Adapters;
  /** The font the part uses now. */
  current: FontRef | undefined;
  onPick: (font: FontRef) => void;
  /** Font families the owner starred. */
  favourites: readonly string[];
  onToggleFavourite: (family: string) => void;
}

/**
 * @example
 * <FontPicker adapters={adapters} current={font} onPick={(font) => setPartFont(font)} />
 */
export function FontPicker({ adapters, current, onPick, favourites, onToggleFavourite }: FontPickerProps) {
  const [tab, setTab] = useState<Tab>('bundled');
  const [windows, setWindows] = useState<string[] | null>(null);
  const [query, setQuery] = useState('');
  const [hits, setHits] = useState<GoogleFontHit[] | null>(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [onlyStarred, setOnlyStarred] = useState(false);
  const shown = (family: string) => !onlyStarred || favourites.includes(family);
  const star = (family: string) => (
    <Star
      on={favourites.includes(family)}
      onLabel={V.unstarFont(family)}
      offLabel={V.starFont(family)}
      onToggle={() => {
        onToggleFavourite(family);
      }}
    />
  );
  const bundled = BUNDLED_FONTS.filter((f) => shown(f.family));
  const installed = windows?.filter(shown);
  const found = hits?.filter((h) => shown(h.family));

  useEffect(() => {
    if (tab !== 'windows' || windows !== null) return;
    let live = true;
    void adapters.listWindowsFonts().then((result) => {
      if (!live) return;
      if (result.ok) setWindows(result.value);
      else setMessage(say(result.error));
    });
    return () => {
      live = false;
    };
  }, [tab, windows, adapters]);

  async function search() {
    setBusy(true);
    setMessage('');
    const result = await adapters.searchGoogleFonts(query);
    setBusy(false);
    if (result.ok) {
      setHits(result.value);
      if (result.value.length === 0) setMessage(T.noResults);
    } else setMessage(say(result.error));
  }

  async function download(hit: GoogleFontHit) {
    setBusy(true);
    setMessage(T.downloading);
    const result = await adapters.downloadGoogleFont(hit.family, hit.weights);
    setBusy(false);
    if (result.ok) {
      setMessage(T.licence);
      onPick(result.value);
    } else setMessage(say(result.error));
  }

  const pick = (font: FontRef | undefined) => {
    if (font) onPick(font);
  };

  return (
    <div className="font-picker">
      <p className="font-current">{current ? `${T.using}: ${current.family}` : T.spotifyOwn}</p>
      <div className="well segmented" role="radiogroup" aria-label={T.where}>
        {(['bundled', 'windows', 'google'] as const).map((id) => (
          <label key={id} className={tab === id ? 'segment segment-on' : 'segment'}>
            <input
              type="radio"
              name="font-source"
              checked={tab === id}
              onChange={() => {
                setTab(id);
                setMessage('');
              }}
            />
            {T.tabs[id]}
          </label>
        ))}
      </div>
      <label className="check">
        <input
          type="checkbox"
          checked={onlyStarred}
          onChange={(e) => {
            setOnlyStarred(e.target.checked);
          }}
        />
        {V.only}
      </label>
      {onlyStarred &&
        (tab === 'bundled'
          ? bundled.length === 0
          : tab === 'windows'
            ? installed?.length === 0
            : found?.length === 0) && <p className="font-note">{V.emptyFonts}</p>}
      {tab === 'bundled' && (
        <ul className="font-list" aria-label={T.tabs.bundled}>
          {bundled.map((f) => (
            <li key={f.id} className="font-item">
              <button
                type="button"
                className="font-row"
                aria-pressed={current?.id === f.id}
                onClick={() => {
                  pick(bundledFontRef(f.id));
                }}
              >
                {f.family}
              </button>
              {star(f.family)}
            </li>
          ))}
        </ul>
      )}
      {tab === 'windows' && (
        <ul className="font-list" aria-label={T.tabs.windows}>
          {windows === null && message === '' && <li className="font-note">{T.loading}</li>}
          {installed?.map((family) => (
            <li key={family} className="font-item">
              <button
                type="button"
                className="font-row"
                aria-pressed={current?.family === family}
                style={{ fontFamily: `"${family}"` }}
                onClick={() => {
                  onPick(windowsFontRef(family));
                }}
              >
                {family}
              </button>
              {star(family)}
            </li>
          ))}
        </ul>
      )}
      {tab === 'google' && (
        <form
          className="font-search"
          onSubmit={(e) => {
            e.preventDefault();
            void search();
          }}
        >
          <input
            type="search"
            aria-label={T.searchLabel}
            placeholder={T.searchPlaceholder}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
            }}
          />
          <button type="submit" className="small" disabled={busy || query.trim() === ''}>
            {T.search}
          </button>
          <ul className="font-list" aria-label={T.tabs.google}>
            {found?.map((hit) => (
              <li key={hit.family} className="font-item">
                <button
                  type="button"
                  className="font-row"
                  disabled={busy}
                  onClick={() => void download(hit)}
                  aria-label={`${T.use} ${hit.family}`}
                >
                  {hit.family}
                  <span className="font-kind">{hit.category}</span>
                </button>
                {star(hit.family)}
              </li>
            ))}
          </ul>
        </form>
      )}
      {message !== '' && (
        <p className="note" role="status">
          {message}
        </p>
      )}
    </div>
  );
}
