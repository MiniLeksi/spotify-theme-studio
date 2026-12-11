// My designs (I-009 U-02): save what the owner is making under a name, then switch between saved designs with one click.

import { useState } from 'react';
import { DESIGNS_TEXT as T } from '../messages';
import { checkName, choiceOf, type SavedEntry } from '../myDesigns';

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
  onApply,
  onEdit,
  onRename,
  onDelete,
}: {
  entries: SavedEntry[];
  loadFailed: boolean;
  canApply: boolean;
  onSave: (name: string) => Promise<SaveOutcome>;
  onApply: (id: string) => void;
  onEdit: (id: string) => void;
  onRename: (id: string, name: string) => Promise<boolean>;
  onDelete: (id: string) => Promise<boolean>;
}) {
  const [name, setName] = useState('');
  const [message, setMessage] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const [renaming, setRenaming] = useState<{ id: string; text: string } | null>(null);
  const [renameError, setRenameError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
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
          const editable = choiceOf(theme) !== undefined;
          return (
            <li key={entry.id} className="design-card" aria-label={theme.name}>
              <span className="home-swatches" aria-hidden="true">
                {[theme.colours.sidebar, theme.colours.main, theme.colours.button, theme.colours.text].map((c, i) => (
                  <span key={i} style={{ background: c }} />
                ))}
              </span>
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
                <strong className="design-name">{theme.name}</strong>
              )}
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
                    disabled={!editable}
                    title={editable ? undefined : T.editUnavailable}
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
    </section>
  );
}
