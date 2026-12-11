// "Your colours" (I-009 U-03): the colour in use, colours applied lately and starred ones, each as a swatch to use again
// with a star, plus a "Favourites only" filter.

import { useState } from 'react';
import { usedColours, type Favourites } from '../favourites';
import { FAV_TEXT as T } from '../messages';
import { Star } from './Star';

/**
 * @example
 * <ColourPicks favourites={fav} current="#8b5cf6" onUse={pickColour} onToggle={(hex) => setFav(toggleColour(fav, hex))} />
 */
export function ColourPicks({
  favourites,
  current,
  onUse,
  onToggle,
}: {
  favourites: Favourites;
  current: string;
  onUse: (hex: string) => void;
  onToggle: (hex: string) => void;
}) {
  const [onlyStarred, setOnlyStarred] = useState(false);
  const colours = usedColours(favourites, current, onlyStarred);
  return (
    <fieldset className="field colour-picks">
      <legend className="field-label">{T.coloursHeading}</legend>
      <label className="check">
        <input
          type="checkbox"
          checked={onlyStarred}
          onChange={(e) => {
            setOnlyStarred(e.target.checked);
          }}
        />
        {T.only}
      </label>
      {colours.length === 0 ? (
        <p className="font-note">{T.emptyColours}</p>
      ) : (
        <ul className="colour-list" aria-label={T.coloursHeading}>
          {colours.map((hex) => (
            <li key={hex} className="colour-item">
              <button
                type="button"
                className="colour-chip"
                aria-label={T.chooseColour(hex)}
                aria-pressed={hex === current.toLowerCase()}
                style={{ background: hex }}
                onClick={() => {
                  onUse(hex);
                }}
              />
              <Star
                on={favourites.colours.includes(hex)}
                onLabel={T.unstarColour(hex)}
                offLabel={T.starColour(hex)}
                onToggle={() => {
                  onToggle(hex);
                }}
              />
            </li>
          ))}
        </ul>
      )}
    </fieldset>
  );
}
