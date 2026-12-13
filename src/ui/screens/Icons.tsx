// The Icons screen (I-007 U-02, U-03): pick a whole icon pack in one click, switch single icons back to Spotify's own, or give
// one icon a picture of the owner's own (uploaded, or found in a free online library).

import { useEffect, useRef, useState } from 'react';
import type { Adapters, AppError, IconFileKind } from '../../adapters';
import { ICON_CATALOGUE, ICON_IDS, ICONS, type IconId } from '../../engine/icons';
import { sanitiseSvg } from '../../engine/svg';
import type { Theme } from '../../engine/theme';
import { ICON_GROUPS } from '../iconGroups';
import type { IconPainter } from '../iconPainter';
import { ICON_PACKS, iconDataUri, iconsFromPack, parsePackAsset, svgDataUri, type PackId } from '../iconPacks';
import { ERROR_MESSAGES, ICONS_TEXT as T } from '../messages';

/** Icons Spotify 1.3.13 gives us a place for (the Now Playing view has none yet). */
const AVAILABLE = ICON_IDS.filter((id) => ICON_CATALOGUE[id].selectors.length > 0);
/** The biggest picture accepted (the Rust shell checks the same number). */
const MAX_FILE_BYTES = 1024 * 1024;
/** The biggest photo opened: it is made small before anything is saved. */
const MAX_PHOTO_BYTES = 30 * 1024 * 1024;
/** How many search results get a live preview. */
const PREVIEWS = 24;

/** Which pack every set icon comes from: a pack id, `'original'` when none is set, `'mixed'` otherwise. */
function activePack(icons: Theme['icons']): PackId | 'original' | 'mixed' {
  const set = AVAILABLE.filter((id) => icons[id] !== undefined);
  if (set.length === 0) return 'original';
  const packs = new Set(set.map((id) => parsePackAsset(icons[id]?.asset ?? '')?.pack));
  const [only] = packs;
  return packs.size === 1 && only !== undefined && set.length === AVAILABLE.length ? only : 'mixed';
}

/** Plain bytes as base64 (in pieces, so a big picture cannot overflow the call stack). */
function toBase64(bytes: Uint8Array): string {
  let text = '';
  for (let i = 0; i < bytes.length; i += 0x8000) text += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(text);
}

const say = (error: AppError) => `${ERROR_MESSAGES[error.kind].message} ${ERROR_MESSAGES[error.kind].action}`;

/** The picture kind from a file name, or `undefined` for anything else. */
function kindOf(name: string): IconFileKind | 'jpg' | undefined {
  const extension = /\.([a-z0-9]+)$/i.exec(name)?.[1]?.toLowerCase();
  if (extension === 'jpg' || extension === 'jpeg') return 'jpg';
  return extension === 'svg' || extension === 'png' || extension === 'webp' ? extension : undefined;
}

/**
 * @example
 * <Icons adapters={adapters} icons={design.icons} onChange={setIcons} />
 */
export function Icons({
  adapters,
  icons,
  onChange,
  painter,
  colours,
}: {
  adapters: Adapters;
  icons: Theme['icons'];
  onChange: (next: Theme['icons']) => void;
  /** Draws the shortcut's picture; without one (a window that cannot draw) the shortcut section stays out. */
  painter?: IconPainter;
  /** The design's colours: the logo is painted in `glyph` on `background`. */
  colours: { glyph: string; background: string };
}) {
  const current = activePack(icons);
  const [openGroups, setOpenGroups] = useState<ReadonlySet<string>>(() => new Set(['player']));
  const [editing, setEditing] = useState<IconId | null>(null);
  const [stencil, setStencil] = useState(true);
  const [message, setMessage] = useState('');
  const [query, setQuery] = useState('');
  const [hits, setHits] = useState<{ id: string; setName: string; licence: string }[] | null>(null);
  // The file picked last, by name: the file control is cleared after each pick (so the same file can be picked again), and
  // the browser's own "No file chosen" would then deny what just happened.
  const [picked, setPicked] = useState('');
  const [previews, setPreviews] = useState<Record<string, string>>({});
  // Pictures that are not from a pack are files in the data folder: read them once to show them.
  const [files, setFiles] = useState<Record<string, string>>({});
  // A row near the bottom of the menu opens its choices out of sight: go there.
  const editor = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // jsdom (the screen tests) has no scrollIntoView, whatever the types say.
    const box = editor.current as { scrollIntoView?: (options: ScrollIntoViewOptions) => void } | null;
    if (editing !== null) box?.scrollIntoView?.({ block: 'nearest' });
  }, [editing]);

  const wanted = AVAILABLE.flatMap((id) => {
    const asset = icons[id]?.asset;
    return asset !== undefined && parsePackAsset(asset) === undefined ? [asset] : [];
  });
  const wantedKey = wanted.join('|');
  useEffect(() => {
    let live = true;
    for (const asset of wantedKey === '' ? [] : wantedKey.split('|')) {
      void adapters.readAsset(asset).then((result) => {
        if (live && result.ok) setFiles((f) => ({ ...f, [asset]: result.value }));
      });
    }
    return () => {
      live = false;
    };
  }, [adapters, wantedKey]);

  // The Spotify shortcut (I-007 U-04).
  const [shortcut, setShortcut] = useState<{ active: boolean; text: string }>({ active: false, text: '' });
  useEffect(() => {
    let live = true;
    void adapters.shortcutIconActive().then((result) => {
      if (live && result.ok) setShortcut((s) => ({ ...s, active: result.value }));
    });
    return () => {
      live = false;
    };
  }, [adapters]);

  async function makeShortcut() {
    if (!painter) return;
    const logo = icons.logo;
    const pack = logo ? parsePackAsset(logo.asset) : undefined;
    // A picture just uploaded may not have been read back yet: read it now.
    const read = async (asset: string) => {
      const result = await adapters.readAsset(asset);
      return result.ok ? result.value : undefined;
    };
    const logoUri = pack
      ? iconDataUri(pack.pack, 'logo')
      : logo
        ? (files[logo.asset] ?? (await read(logo.asset)))
        : iconDataUri('rounded', 'logo');
    // The owner's own picture stays see-through where it is; a pack's line drawing needs the square behind it to be seen.
    const behind = logo && !pack ? undefined : colours.background;
    const png =
      logoUri === undefined ? undefined : await painter.toPng(logoUri, colours.glyph, behind, logo?.mode ?? 'mask');
    if (png === undefined) {
      setShortcut((s) => ({ ...s, text: T.shortcutNoPicture }));
      return;
    }
    const made = await adapters.setShortcutIcon(png);
    setShortcut(made.ok ? { active: true, text: T.shortcutDone } : { active: shortcut.active, text: say(made.error) });
  }

  async function removeShortcut() {
    const removed = await adapters.resetShortcutIcon();
    setShortcut(
      removed.ok ? { active: false, text: T.shortcutGone } : { active: shortcut.active, text: say(removed.error) },
    );
  }

  const withPack = (pack: PackId): Theme['icons'] =>
    Object.fromEntries(Object.entries(iconsFromPack(pack)).filter(([id]) => AVAILABLE.includes(id as IconId)));

  function toggle(id: IconId, on: boolean) {
    const rest = Object.fromEntries(Object.entries(icons).filter(([key]) => key !== id));
    if (!on) {
      onChange(rest);
      return;
    }
    const pack = current === 'original' || current === 'mixed' ? 'rounded' : current;
    onChange({ ...rest, [id]: { asset: `pack:${pack}/${id}`, mode: 'mask' } });
  }

  /** The picture of the owner's own on the icon being edited, if it has one (not a pack's). */
  const chosen = editing === null ? undefined : icons[editing];
  const own = chosen && parsePackAsset(chosen.asset) === undefined ? chosen : undefined;

  /** The box: how the current picture is drawn, or (with none yet) how the next drawing will be. */
  function setOneColour(on: boolean) {
    if (editing === null || !own) {
      setStencil(on);
      return;
    }
    onChange({ ...icons, [editing]: { asset: own.asset, mode: on ? 'mask' : 'picture' } });
    if (editing === 'logo') setShortcut((s) => ({ ...s, text: '' }));
  }

  /**
   * Saves an already-cleaned picture and makes it the icon being edited. `drawing` false: it keeps its own colours,
   * whatever the box says, or only its outline would be left.
   */
  async function keep(id: IconId, base64: string, kind: IconFileKind, drawing = true) {
    const saved = await adapters.saveIconFile(base64, kind);
    if (!saved.ok) {
      setMessage(say(saved.error));
      return;
    }
    const mode = stencil && drawing ? 'mask' : 'picture';
    onChange({ ...icons, [id]: { asset: saved.value, mode } });
    // The shortcut keeps its old picture until its button is pressed again, so its old "Done" must go.
    if (id === 'logo') setShortcut((s) => ({ ...s, text: '' }));
    setMessage(id === 'logo' && painter ? T.savedLogo : mode === 'picture' ? T.savedPhoto : T.saved);
  }

  async function upload(id: IconId, file: File | undefined) {
    if (!file) return;
    setMessage('');
    const kind = kindOf(file.name);
    if (kind === undefined) {
      setMessage(T.badKind);
      return;
    }
    if (kind !== 'svg' && painter) {
      if (file.size > MAX_PHOTO_BYTES) {
        setMessage(T.photoTooBig);
        return;
      }
      const small = await painter.shrink(file);
      if (small) await keep(id, small.pngBase64, 'png', small.drawing);
      else setMessage(T.badPicture);
      return;
    }
    // Without a painter nothing can be made smaller or turned into a PNG.
    if (kind === 'jpg') {
      setMessage(T.badKind);
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setMessage(T.tooBig);
      return;
    }
    const bytes = new Uint8Array(await file.arrayBuffer());
    if (kind !== 'svg') {
      await keep(id, toBase64(bytes), kind);
      return;
    }
    const clean = sanitiseSvg(new TextDecoder().decode(bytes));
    if (!clean.ok) {
      setMessage(`${T.svgRefused} ${clean.error.map((e) => e.replace(/\.$/, '').replace(/^It /, 'it ')).join('; ')}.`);
      return;
    }
    await keep(id, toBase64(new TextEncoder().encode(clean.value)), 'svg');
  }

  async function search() {
    setMessage(T.searching);
    setHits(null);
    const found = await adapters.searchIcons(query);
    if (!found.ok) {
      setMessage(say(found.error));
      return;
    }
    setMessage(found.value.length === 0 ? T.noHits : T.licenceNote);
    setHits(found.value);
    for (const hit of found.value.slice(0, PREVIEWS)) {
      void adapters.fetchIconSvg(hit.id).then((svg) => {
        const clean = svg.ok ? sanitiseSvg(svg.value) : undefined;
        if (clean?.ok) setPreviews((p) => ({ ...p, [hit.id]: svgDataUri(clean.value) }));
      });
    }
  }

  async function chooseHit(id: IconId, hitId: string) {
    setMessage('');
    const svg = await adapters.fetchIconSvg(hitId);
    if (!svg.ok) {
      setMessage(say(svg.error));
      return;
    }
    const clean = sanitiseSvg(svg.value);
    if (!clean.ok) {
      setMessage(`${T.svgRefused} ${clean.error.join(' ')}`);
      return;
    }
    await keep(id, toBase64(new TextEncoder().encode(clean.value)), 'svg');
  }

  const sampleStyle = (uri: string | undefined) =>
    uri === undefined ? undefined : { maskImage: `url("${uri}")`, WebkitMaskImage: `url("${uri}")` };

  /** Shows the choices for one icon (or none), without what was said or found for the one before. */
  function pickIcon(id: IconId | null) {
    setEditing(id);
    setMessage('');
    setHits(null);
    setPicked('');
  }

  function toggleGroup(group: string) {
    const opening = !openGroups.has(group);
    setOpenGroups((open) => {
      const next = new Set(open);
      if (!next.delete(group)) next.add(group);
      return next;
    });
    // The shortcut group holds one icon: its picture and the shortcut's buttons are one box, shown straight away.
    if (opening && group === 'shortcut') pickIcon('logo');
  }

  /** One icon: its picture, its name (which opens the choices under the row) and the switch. */
  function row(id: IconId) {
    const available = AVAILABLE.includes(id);
    const ref = icons[id];
    const parsed = ref ? parsePackAsset(ref.asset) : undefined;
    const uri = parsed ? iconDataUri(parsed.pack, id) : ref ? files[ref.asset] : undefined;
    const inColour = uri !== undefined && ref?.mode === 'picture';
    return (
      <li key={id}>
        <div className="icon-row">
          <span
            className={
              inColour ? 'icon-sample icon-sample-picture' : uri ? 'icon-sample' : 'icon-sample icon-sample-empty'
            }
            aria-hidden="true"
            style={inColour ? { backgroundImage: `url("${uri}")` } : sampleStyle(uri)}
          />
          {available ? (
            <>
              <button
                type="button"
                className="icon-row-name"
                aria-label={T.choosePicture(ICONS[id])}
                aria-expanded={editing === id}
                onClick={() => {
                  pickIcon(editing === id ? null : id);
                }}
              >
                <span className="icon-name">{ICONS[id]}</span>
                <span aria-hidden="true">{editing === id ? '▾' : '▸'}</span>
              </button>
              <input
                type="checkbox"
                aria-label={T.switchOn(ICONS[id])}
                title={T.use}
                checked={ref !== undefined}
                onChange={(e) => {
                  toggle(id, e.target.checked);
                }}
              />
            </>
          ) : (
            <span className="icon-row-name icon-row-off">
              <span className="icon-name">{ICONS[id]}</span>
              <span className="field-label">{T.unavailable}</span>
            </span>
          )}
        </div>
        {id === 'logo' && <p className="field-label">{T.shortcutOnly}</p>}
        {editing === id && editorFor(id)}
      </li>
    );
  }

  /** The choices for one icon: a picture of the owner's own, or one from the free library. */
  function editorFor(id: IconId) {
    // The logo is only for the shortcut, so choosing its picture and making the shortcut are one box.
    const logo = id === 'logo';
    const title = logo ? T.shortcutHeading : T.picturePanel(ICONS[id]);
    return (
      <div ref={editor} className="icon-editor" role="group" aria-label={title}>
        <h3 className="field-label">{title}</h3>
        {logo && painter && <p>{T.shortcutHelp}</p>}
        <div className="field">
          <span className="field-label">{T.upload}</span>
          <label className="small file-pick">
            <span aria-hidden="true">{T.pickFile}</span>
            <input
              type="file"
              className="sr-only"
              aria-label={T.upload}
              accept=".jpg,.jpeg,.png,.webp,.svg,image/jpeg,image/png,image/webp,image/svg+xml"
              onChange={(e) => {
                const file = e.target.files?.[0];
                setPicked(file?.name ?? '');
                void upload(id, file);
                e.target.value = '';
              }}
            />
          </label>
          {picked !== '' && <span className="field-label file-name">{T.chosenFile(picked)}</span>}
        </div>
        <label className="icon-use">
          <input
            type="checkbox"
            aria-label={T.stencil}
            checked={own ? own.mode === 'mask' : stencil}
            onChange={(e) => {
              setOneColour(e.target.checked);
            }}
          />
          <span title={T.stencilHelp}>{T.stencil}</span>
        </label>
        <form
          className="save-form"
          onSubmit={(e) => {
            e.preventDefault();
            void search();
          }}
        >
          <span className="well">
            <input
              value={query}
              maxLength={40}
              aria-label={T.searchLabel}
              placeholder={T.searchLabel}
              onChange={(e) => {
                setQuery(e.target.value);
              }}
            />
          </span>
          <button type="submit" className="small">
            {T.search}
          </button>
        </form>
        <p role="status" className="field-label" data-status="picture">
          {message}
        </p>
        {hits !== null && (
          <ul className="icon-grid">
            {hits.map((hit) => (
              <li key={hit.id} className="icon-tile">
                <span
                  className={previews[hit.id] ? 'icon-sample' : 'icon-sample icon-sample-empty'}
                  aria-hidden="true"
                  style={sampleStyle(previews[hit.id])}
                />
                <span className="icon-name">{hit.id}</span>
                <span className="field-label">
                  {hit.setName} · {hit.licence}
                </span>
                <button
                  type="button"
                  className="small"
                  aria-label={T.chooseHit(hit.id)}
                  onClick={() => {
                    void chooseHit(id, hit.id);
                  }}
                >
                  {T.use}
                </button>
              </li>
            ))}
          </ul>
        )}
        {logo ? (
          painter && shortcutActions()
        ) : (
          <button
            type="button"
            className="small"
            onClick={() => {
              pickIcon(null);
            }}
          >
            {T.close}
          </button>
        )}
      </div>
    );
  }

  /** Makes and removes the desktop shortcut that wears the logo icon (I-007 U-04). */
  function shortcutActions() {
    return (
      <>
        <div className="guide-actions">
          <button
            type="button"
            className="small"
            onClick={() => {
              void makeShortcut();
            }}
          >
            {T.shortcutMake}
          </button>
          {shortcut.active && (
            <button
              type="button"
              className="small"
              onClick={() => {
                void removeShortcut();
              }}
            >
              {T.shortcutReset}
            </button>
          )}
        </div>
        <p role="status" className="field-label" data-status="shortcut">
          {shortcut.text}
        </p>
        <p className="field-label">{T.shortcutWindowNote}</p>
      </>
    );
  }

  return (
    <section className="icons-screen" role="region" aria-labelledby="icons-title">
      <h2 id="icons-title" className="panel-title">
        {T.title}
      </h2>
      <p className="field-label">{T.intro}</p>

      <div className="pack-choice" role="radiogroup" aria-label={T.packs}>
        <button
          type="button"
          role="radio"
          aria-checked={current === 'original'}
          className={current === 'original' ? 'source source-active' : 'source'}
          onClick={() => {
            onChange({});
          }}
        >
          {T.original}
        </button>
        {ICON_PACKS.map((pack) => (
          <button
            key={pack.id}
            type="button"
            role="radio"
            aria-checked={current === pack.id}
            className={current === pack.id ? 'source source-active' : 'source'}
            title={pack.blurb}
            onClick={() => {
              onChange(withPack(pack.id));
            }}
          >
            {pack.name}
          </button>
        ))}
      </div>
      {current === 'mixed' && <p className="field-label">{T.mixed}</p>}

      {ICON_GROUPS.map((group) => {
        const open = openGroups.has(group.id);
        const count = group.ids.filter((id) => icons[id] !== undefined).length;
        return (
          <div key={group.id} className="icon-group">
            <h3>
              <button
                type="button"
                className="icon-group-head"
                aria-expanded={open}
                onClick={() => {
                  toggleGroup(group.id);
                }}
              >
                <span>{group.title}</span>
                {count > 0 && <span className="field-label">{T.changed(count)}</span>}
                <span aria-hidden="true">{open ? '▾' : '▸'}</span>
              </button>
            </h3>
            {open && (
              <>
                <ul className="icon-list">{group.ids.map((id) => row(id))}</ul>
                {group.id === 'shortcut' && painter && editing !== 'logo' && (
                  <div className="icon-editor" role="group" aria-label={T.shortcutHeading}>
                    <h3 className="field-label">{T.shortcutHeading}</h3>
                    <p>{T.shortcutHelp}</p>
                    {shortcutActions()}
                  </div>
                )}
              </>
            )}
          </div>
        );
      })}
    </section>
  );
}
