// Mixing one part (I-003 U-04): copy the selected part's style from a template after seeing it next to the owner's own
// version, or switch the part off so Spotify draws it its own way.

import { useState } from 'react';
import { copyPartStyle, switchOffPart } from '../../engine/mix';
import type { PartId } from '../../engine/parts';
import { TEMPLATES, templateById } from '../../engine/templates';
import type { Theme } from '../../engine/theme';
import { MIX_TEXT as T } from '../messages';
import { Sample } from './Compare';

/**
 * @example
 * <PartMix part="song-titles" design={design} onAccept={(next) => setParts(next.parts)} />
 */
export function PartMix({
  part,
  design,
  onAccept,
}: {
  part: PartId;
  /** The design as it is now, with the part styles in progress. */
  design: Theme;
  /** The design after the owner accepts (only its `parts` and `fonts` are used). */
  onAccept: (next: Theme) => void;
}) {
  const [templateId, setTemplateId] = useState('');
  const template = templateById(templateId);
  const copied = template ? copyPartStyle(design, template, part) : undefined;

  return (
    <div className="field part-mix">
      <span className="field-label">{T.heading}</span>
      <label className="field">
        <span className="field-label">{T.copyLabel}</span>
        <select
          value={templateId}
          onChange={(e) => {
            setTemplateId(e.target.value);
          }}
        >
          <option value="">{T.none}</option>
          {TEMPLATES.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>
      </label>
      {template && copied && (
        <div className="mix-preview">
          <div className="samples">
            <Sample design={template} part={part} label={T.theirs(template.name)} />
            <Sample design={design} part={part} label={T.yours} />
            <Sample design={copied} part={part} label={T.withChange} />
          </div>
          <div className="design-actions">
            <button
              type="button"
              className="small"
              onClick={() => {
                onAccept(copied);
                setTemplateId('');
              }}
            >
              {T.copy}
            </button>
            <button
              type="button"
              className="small"
              onClick={() => {
                setTemplateId('');
              }}
            >
              {T.cancel}
            </button>
          </div>
        </div>
      )}
      <button
        type="button"
        className="small"
        title={T.switchOffHint}
        onClick={() => {
          onAccept(switchOffPart(design, part));
        }}
      >
        {T.switchOff}
      </button>
    </div>
  );
}
