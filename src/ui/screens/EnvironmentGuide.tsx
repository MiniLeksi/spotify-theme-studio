// The friendly full-screen guide shown when Spotify or Spicetify isn't ready (I-005 U-04). It only explains: installing
// and uninstalling are things the owner does themselves (CLAUDE.md §5.4); the app never does them.

import type { Environment } from '../../adapters';
import { GUIDE_TEXT as G, SPICETIFY_INSTALL_COMMAND } from '../messages';

/**
 * @example
 * <EnvironmentGuide environment={env} copied={false} copyFailed={false} onCopy={copy} onCheckAgain={check} onContinue={hide} />
 */
export function EnvironmentGuide({
  environment,
  copied,
  copyFailed,
  onCopy,
  onCheckAgain,
  onContinue,
}: {
  environment: Environment;
  copied: boolean;
  copyFailed: boolean;
  onCopy: () => void;
  onCheckAgain: () => void;
  onContinue: () => void;
}) {
  const spotifyProblem = environment.spotify !== 'desktop';
  const spicetifyProblem = environment.spicetifyVersion === null;
  return (
    <section className="guide" role="region" aria-labelledby="guide-title">
      <h2 id="guide-title" className="guide-title">
        {G.title}
      </h2>
      <p>{G.intro}</p>

      {spotifyProblem && (
        <div className="guide-block">
          <h3>{environment.spotify === 'store' ? G.storeHeading : G.missingHeading}</h3>
          <ol>
            {(environment.spotify === 'store' ? G.storeSteps : G.missingSteps).map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        </div>
      )}

      {spicetifyProblem && (
        <div className="guide-block">
          <h3>{G.spicetifyHeading}</h3>
          <ol>
            {G.spicetifySteps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
          <span className="command">
            <code>{SPICETIFY_INSTALL_COMMAND}</code>
            <button type="button" className="small" onClick={onCopy}>
              {copied ? G.copied : G.copy}
            </button>
            {copyFailed && <span className="field-error">{G.copyFailed}</span>}
          </span>
        </div>
      )}

      <div className="guide-actions">
        <button type="button" className="apply" onClick={onCheckAgain}>
          {G.checkAgain}
        </button>
        <button type="button" className="small" onClick={onContinue}>
          {G.continue}
        </button>
      </div>
    </section>
  );
}
