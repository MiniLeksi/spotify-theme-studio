// My designs (I-009 U-02): save what the owner is making under a name, then switch between saved designs with one click.

import { useState, type ReactNode } from 'react';
import type { AppError } from '../../adapters';
import type { Theme } from '../../engine/theme';
import { DESIGNS_TEXT as T, ERROR_MESSAGES } from '../messages';
import { checkName, type SavedEntry } from '../myDesigns';

export type SaveOutcome = { ok: true; name: string } | { ok: false };

/**
 * @example
 * <MyDesigns entries={entries} onSave={save} onApply={apply} onEdit={edit} onRename={rename} onDelete={remove} canApply />
 */
export function MyDesigns({
  entries,
  loadFailed,
  canApply,
  onSave,
  editing,
  problem,
  onShow,
  onSaveChanges,
  onApply,
  onEdit,
  onRename,
  onDelete,
  onRestore,
  picture,
  onPeek,
}: {
  entries: SavedEntry[];
  loadFailed: boolean;
  canApply: boolean;
  onSave: (name: string) => Promise<SaveOutcome>;
  /** The saved design that is in the preview, if any. */
  editing?: string | undefined;
  /** Why a design could not be opened, shown on its card. */
  problem?: { id: string; text: string } | undefined;
  onShow: (id: string) => void;
  /** Writes what the preview shows into the design in `editing`. */
  onSaveChanges: () => Promise<boolean>;
  onApply: (id: string) => void;
  onEdit: (id: string) => void;
  onRename: (id: string, name: string) => Promise<boolean>;
  onDelete: (id: string) => Promise<boolean>;
  /** Puts Spotify back to normal (it restarts); resolves with the failure, or null when it worked. */
  onRestore: () => Promise<AppError | null>;
  /** The small picture of a design. */
  picture: (theme: Theme) => ReactNode;
  /** The owner is only looking at this design (cursor or keyboard on its picture); undefined when they move on. */
  onPeek: (theme: Theme | undefined) => void;
}) {
  const [name, setName] = useState('');
  const [message, setMessage] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const [renaming, setRenaming] = useState<{ id: string; text: string } | null>(null);
  const [renameError, setRenameError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [restore, setRestore] = useState<'idle' | 'asking' | 'working' | 'done' | AppError>('idle');
  const names = entries.flatMap((e) => ('theme' in e ? [e.theme.name] : []));

  async function save() {
    const check = checkName(name, names);
    if (!check.ok) {
      setMessage({ kind: 'error', text: T.nameProblems[check.reason] });
      return;
    }
    const outcome = await onSave(check.name);
    if (outcome.ok) {
      setName('');
      setMessage({ kind: 'ok', text: T.saved(outcome.name) });
    } else {
      setMessage({ kind: 'error', text: T.saveFailed });
    }
  }

  async function saveChanges(designName: string) {
    const ok = await onSaveChanges();
    setMessage(ok ? { kind: 'ok', text: T.savedChanges(designName) } : { kind: 'error', text: T.saveFailed });
  }

  async function finishRename(entry: { id: string; theme: { name: string } }) {
    if (renaming === null) return;
    const check = checkName(renaming.text, names, entry.theme.name);
    if (!check.ok) {
      setRenameError(T.nameProblems[check.reason]);
      return;
    }
    if (await onRename(entry.id, check.name)) {
      setRenaming(null);
      setRenameError(null);
    } else {
      setRenameError(T.saveFailed);
    }
  }

  return (
    <section className="designs" aria-labelledby="designs-title">
      <h2 id="designs-title" className="panel-title">
        {T.title}
      </h2>

      <form
        className="save-form"
        onSubmit={(e) => {
          e.preventDefault();
          void save();
        }}
      >
        <label className="field">
          <span className="field-label">{T.saveHeading}</span>
          <span className="well">
            <input
              value={name}
              placeholder={T.namePlaceholder}
              maxLength={60}
              aria-label={T.nameLabel}
              onChange={(e) => {
                setName(e.target.value);
                setMessage(null);
              }}
            />
          </span>
        </label>
        <button type="submit" className="small">
          {T.save}
        </button>
      </form>
      <p className={message?.kind === 'error' ? 'field-error' : 'field-label'} role="status">
        {message?.text ?? ''}
      </p>

      {loadFailed && <p className="field-error">{T.loadFailed}</p>}
      {entries.length === 0 && !loadFailed && <p className="field-label">{T.empty}</p>}

      <ul className="design-list">
        {entries.map((entry) => {
          if ('damaged' in entry) {
            return (
              <li key={entry.id} className="design-card design-damaged">
                <strong>{entry.id}</strong>
                <span className="field-error">{T.damaged}</span>
                <details>
                  <summary>{T.damagedWhy}</summary>
                  <ul>
                    {entry.damaged.map((line) => (
                      <li key={line}>{line}</li>
                    ))}
                  </ul>
                </details>
                <div className="design-actions">
                  <button type="button" className="small" onClick={() => void onDelete(entry.id)}>
                    {T.delete}
                  </button>
                </div>
              </li>
            );
          }
          const { theme } = entry;
          const shown = editing === entry.id;
          return (
            <li key={entry.id} className={shown ? 'design-card design-shown' : 'design-card'} aria-label={theme.name}>
              {renaming?.id === entry.id && picture(theme)}
              {renaming?.id === entry.id ? (
                <form
                  className="rename-form"
                  onSubmit={(e) => {
                    e.preventDefault();
                    void finishRename(entry);
                  }}
                >
                  <span className="well">
                    <input
                      autoFocus
                      aria-label={T.nameLabel}
                      value={renaming.text}
                      maxLength={60}
                      onChange={(e) => {
                        setRenaming({ id: entry.id, text: e.target.value });
                        setRenameError(null);
                      }}
                    />
                  </span>
                  <button type="submit" className="small">
                    {T.renameSave}
                  </button>
                  <button
                    type="button"
                    className="small"
                    onClick={() => {
                      setRenaming(null);
                      setRenameError(null);
                    }}
                  >
                    {T.cancel}
                  </button>
                  {renameError !== null && <span className="field-error">{renameError}</span>}
                </form>
              ) : (
                <button
                  type="button"
                  className="design-show"
                  aria-label={T.show(theme.name)}
                  aria-pressed={shown}
                  onClick={() => {
                    onPeek(undefined);
                    onShow(entry.id);
                  }}
                  onMouseEnter={() => {
                    onPeek(theme);
                  }}
                  onMouseLeave={() => {
                    onPeek(undefined);
                  }}
                  onFocus={(e) => {
                    // A mouse click focuses too: only the keyboard should start looking here.
                    if (!e.currentTarget.matches(':active')) onPeek(theme);
                  }}
                  onBlur={() => {
                    onPeek(undefined);
                  }}
                >
                  {picture(theme)}
                  <strong className="design-name">{theme.name}</strong>
                </button>
              )}
              {shown && <span className="field-label">{T.showing}</span>}
              {problem?.id === entry.id && <span className="field-error">{problem.text}</span>}
              {deleting === entry.id ? (
                <div className="design-actions" role="group" aria-label={T.deleteAsk(theme.name)}>
                  <span>{T.deleteAsk(theme.name)}</span>
                  <button
                    type="button"
                    className="small"
                    onClick={() => {
                      void onDelete(entry.id).then(() => {
                        setDeleting(null);
                      });
                    }}
                  >
                    {T.deleteYes}
                  </button>
                  <button
                    type="button"
                    className="small"
                    onClick={() => {
                      setDeleting(null);
                    }}
                  >
                    {T.deleteNo}
                  </button>
                </div>
              ) : (
                <div className="design-actions" role="group" aria-label={T.forName(theme.name)}>
                  {shown && (
                    <button type="button" className="small wide" onClick={() => void saveChanges(theme.name)}>
                      {T.saveChanges}
                    </button>
                  )}
                  <button
                    type="button"
                    className="small"
                    disabled={!canApply}
                    onClick={() => {
                      onApply(entry.id);
                    }}
                  >
                    {T.apply}
                  </button>
                  <button
                    type="button"
                    className="small"
                    onClick={() => {
                      onEdit(entry.id);
                    }}
                  >
                    {T.edit}
                  </button>
                  <button
                    type="button"
                    className="small"
                    onClick={() => {
                      setRenaming({ id: entry.id, text: theme.name });
                    }}
                  >
                    {T.rename}
                  </button>
                  <button
                    type="button"
                    className="small"
                    onClick={() => {
                      setDeleting(entry.id);
                    }}
                  >
                    {T.delete}
                  </button>
                </div>
              )}
            </li>
          );
        })}
      </ul>

      <section className="restore" aria-labelledby="restore-title">
        <h3 id="restore-title" className="field-label">
          {T.restoreHeading}
        </h3>
        <p>{T.restoreHelp}</p>
        {restore === 'asking' ? (
          <div className="design-actions" role="group" aria-label={T.restoreAsk}>
            <span>{T.restoreAsk}</span>
            <button
              type="button"
              className="small"
              onClick={() => {
                setRestore('working');
                void onRestore().then((error) => {
                  setRestore(error ?? 'done');
                });
              }}
            >
              {T.restoreYes}
            </button>
            <button
              type="button"
              className="small"
              onClick={() => {
                setRestore('idle');
              }}
            >
              {T.restoreNo}
            </button>
          </div>
        ) : (
          <button
            type="button"
            className="small"
            disabled={restore === 'working'}
            onClick={() => {
              setRestore('asking');
            }}
          >
            {T.restore}
          </button>
        )}
        <p role="status" className={typeof restore === 'object' ? 'field-error' : 'field-label'}>
          {restore === 'working' && T.restoring}
          {restore === 'done' && T.restored}
          {typeof restore === 'object' &&
            `${ERROR_MESSAGES[restore.kind].message} ${ERROR_MESSAGES[restore.kind].action}`}
        </p>
      </section>
    </section>
  );
}
