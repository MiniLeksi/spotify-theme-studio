// The Icons screen (I-007 U-02): pick a whole icon pack in one click, then switch single icons back to Spotify's own.

import { ICON_CATALOGUE, ICON_IDS, ICONS, type IconId } from '../../engine/icons';
import type { Theme } from '../../engine/theme';
import { ICON_PACKS, iconDataUri, iconsFromPack, parsePackAsset, type PackId } from '../iconPacks';
import { ICONS_TEXT as T } from '../messages';

/** Icons Spotify 1.3.13 gives us a place for (the Now Playing view has none yet). */
const AVAILABLE = ICON_IDS.filter((id) => ICON_CATALOGUE[id].selectors.length > 0);

/** Which pack every set icon comes from: a pack id, `'original'` when none is set, `'mixed'` otherwise. */
function activePack(icons: Theme['icons']): PackId | 'original' | 'mixed' {
  const set = AVAILABLE.filter((id) => icons[id] !== undefined);
  if (set.length === 0) return 'original';
  const packs = new Set(set.map((id) => parsePackAsset(icons[id]?.asset ?? '')?.pack));
  const [only] = packs;
  return packs.size === 1 && only !== undefined && set.length === AVAILABLE.length ? only : 'mixed';
}

/**
 * @example
 * <Icons icons={design.icons} onChange={setIcons} />
 */
export function Icons({ icons, onChange }: { icons: Theme['icons']; onChange: (next: Theme['icons']) => void }) {
  const current = activePack(icons);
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

      <ul className="icon-grid">
        {ICON_IDS.map((id) => {
          const available = AVAILABLE.includes(id);
          const ref = icons[id];
          const parsed = ref ? parsePackAsset(ref.asset) : undefined;
          return (
            <li key={id} className="icon-tile">
              <span
                className={parsed ? 'icon-sample' : 'icon-sample icon-sample-empty'}
                aria-hidden="true"
                style={
                  parsed
                    ? {
                        maskImage: `url("${iconDataUri(parsed.pack, id)}")`,
                        WebkitMaskImage: `url("${iconDataUri(parsed.pack, id)}")`,
                      }
                    : undefined
                }
              />
              <span className="icon-name">{ICONS[id]}</span>
              {available ? (
                <label className="icon-use">
                  <input
                    type="checkbox"
                    aria-label={T.switchOn(ICONS[id])}
                    checked={ref !== undefined}
                    onChange={(e) => {
                      toggle(id, e.target.checked);
                    }}
                  />
                  <span>{T.use}</span>
                </label>
              ) : (
                <span className="field-label">{T.unavailable}</span>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
