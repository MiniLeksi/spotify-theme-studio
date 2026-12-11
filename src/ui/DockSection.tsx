// One menu in the studio's left column (I-015): a header that drops its content open and folds it away again.
// A folded menu is only hidden, never thrown away, so whatever was typed or chosen in it is still there when it is opened again.

import { useId, useState, type ReactNode } from 'react';
import { Glyph, type GlyphName } from './glyphs';

/**
 * @example
 * <DockSection id="colour" title="One colour" glyph="colour" summary="#1DB954" open={open} onToggle={toggle}>
 *   <ColourControls />
 * </DockSection>
 */
export function DockSection({
  id,
  title,
  glyph,
  summary,
  note,
  open,
  disabled = false,
  onToggle,
  children,
}: {
  id: string;
  title: string;
  glyph: GlyphName;
  /** A short line beside the title that says what is set inside (shown while folded too). */
  summary?: string | undefined;
  /** A small remark that replaces the summary (for example "Coming soon"). */
  note?: string;
  open: boolean;
  disabled?: boolean;
  onToggle: () => void;
  children: ReactNode;
}) {
  const bodyId = useId();
  const noteId = useId();
  // The content is built the first time the menu opens (so a closed one costs nothing), then kept.
  const [built, setBuilt] = useState(open);
  if (open && !built) setBuilt(true);
  const line = note ?? summary;
  return (
    <section className={open ? 'dock-section dock-section-open' : 'dock-section'} data-section={id}>
      <h3 className="dock-head">
        <button
          type="button"
          className="dock-toggle"
          aria-label={title}
          aria-expanded={open}
          aria-controls={bodyId}
          {...(line === undefined ? {} : { 'aria-describedby': noteId })}
          disabled={disabled}
          onClick={onToggle}
        >
          <span className="dock-glyph">
            <Glyph name={glyph} size={20} />
          </span>
          <span className="dock-title" aria-hidden="true">
            {title}
          </span>
          {line !== undefined && (
            <span id={noteId} className="dock-summary">
              {line}
            </span>
          )}
          <span className="dock-chevron">
            <Glyph name="chevron" size={16} />
          </span>
        </button>
      </h3>
      <div id={bodyId} className="dock-body" hidden={!open}>
        {built && children}
      </div>
    </section>
  );
}
