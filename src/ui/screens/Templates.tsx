// The Templates gallery (I-003 U-02, U-04): a card per ready-made design with a small preview drawn in its colours, and
// buttons to take it whole or just one layer of it.

import type { Theme } from '../../engine/theme';
import type { TemplateLayer } from '../../engine/mix';
import { gradientCss } from '../../engine/gradient';
import { TEMPLATES_TEXT as T } from '../messages';
import { spiceVariables } from '../SpotifyPreview';

/** A tiny Spotify-like picture in the template's colours (sidebar, heading, rows, round play button). */
function Mini({ template }: { template: Theme }) {
  const heading = template.fonts.find((f) => f.id === template.parts['big-headings']?.font);
  return (
    <div
      className={template.gradient ? 'mini mini-gradient' : 'mini'}
      style={{
        ...spiceVariables(template.colours),
        ...(template.gradient
          ? { backgroundImage: gradientCss(template.gradient.colours, template.gradient.angle) }
          : {}),
      }}
      aria-hidden="true"
    >
      <span className="mini-side" />
      <span className="mini-main">
        <span className="mini-heading" style={heading ? { fontFamily: `"${heading.family}", serif` } : undefined}>
          {template.name}
        </span>
        <span className="mini-row" />
        <span className="mini-row mini-row-on" />
        <span className="mini-row" />
      </span>
      <span className="mini-play" />
    </div>
  );
}

/**
 * @example
 * <Templates templates={TEMPLATES} onUse={(t, layer) => load(t, layer)} />
 */
export function Templates({
  templates,
  onUse,
}: {
  templates: readonly Theme[];
  onUse: (template: Theme, layer: TemplateLayer) => void;
}) {
  return (
    <section className="templates" aria-labelledby="templates-title">
      <h2 id="templates-title" className="panel-title">
        {T.title}
      </h2>
      <p className="field-label">{T.intro}</p>
      <ul className="template-grid">
        {templates.map((template) => {
          const hasIcons = Object.keys(template.icons).length > 0;
          return (
            <li key={template.id} className="design-card" aria-label={T.forName(template.name)}>
              <Mini template={template} />
              <strong className="design-name">
                {template.name} <span className="field-label">{template.mode === 'dark' ? T.dark : T.light}</span>
              </strong>
              <div className="design-actions">
                <button
                  type="button"
                  className="small"
                  onClick={() => {
                    onUse(template, 'all');
                  }}
                >
                  {T.useWhole}
                </button>
              </div>
              <div className="design-actions" role="group" aria-label={T.layersLabel}>
                <button
                  type="button"
                  className="small"
                  onClick={() => {
                    onUse(template, 'colours');
                  }}
                >
                  {T.colours}
                </button>
                <button
                  type="button"
                  className="small"
                  onClick={() => {
                    onUse(template, 'fonts-and-shapes');
                  }}
                >
                  {T.fontsAndShapes}
                </button>
                <button
                  type="button"
                  className="small"
                  disabled={!hasIcons}
                  title={hasIcons ? undefined : T.noIcons}
                  onClick={() => {
                    onUse(template, 'icons');
                  }}
                >
                  {T.icons}
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
