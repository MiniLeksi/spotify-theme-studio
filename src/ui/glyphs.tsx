// The app's own small line icons (I-014): one set, one stroke weight, drawn in the current text colour so the tiles and the top
// bar stay consistent. Not Spotify's icons (those are the Icons screen's job).

export type GlyphName =
  | 'home'
  | 'settings'
  | 'colour'
  | 'photo'
  | 'templates'
  | 'parts'
  | 'icons'
  | 'menus'
  | 'buttons'
  | 'gradient'
  | 'designs'
  | 'chevron'
  | 'compare';

/** Path data on a 24 × 24 grid, drawn with a 1.7 stroke. */
const PATHS: Record<GlyphName, string[]> = {
  home: ['M3.5 11.2 12 4l8.5 7.2', 'M5.8 9.6V20h12.4V9.6', 'M10 20v-5.4h4V20'],
  settings: [
    'M12 15.2a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4Z',
    'M19.2 13.4a7.4 7.4 0 0 0 0-2.8l1.8-1.4-1.8-3.1-2.1.8a7.3 7.3 0 0 0-2.4-1.4L14.4 3h-3.6l-.3 2.5a7.3 7.3 0 0 0-2.4 1.4l-2.1-.8-1.8 3.1 1.8 1.4a7.4 7.4 0 0 0 0 2.8l-1.8 1.4 1.8 3.1 2.1-.8c.7.6 1.5 1.1 2.4 1.4l.3 2.5h3.6l.3-2.5c.9-.3 1.7-.8 2.4-1.4l2.1.8 1.8-3.1-1.8-1.4Z',
  ],
  colour: ['M12 3.5s6 6.2 6 10.4a6 6 0 0 1-12 0C6 9.7 12 3.5 12 3.5Z', 'M9.2 14.4a3 3 0 0 0 2.2 2.6'],
  photo: ['M4 5.5h16v13H4Z', 'M4 16l4.5-4.5 3.5 3.5 3-3L20 16', 'M15.5 9.2h.01'],
  templates: ['M4 4.5h7v7H4Z', 'M13 4.5h7v4.5h-7Z', 'M13 11h7v8.5h-7Z', 'M4 13.5h7v6H4Z'],
  parts: ['M4 7h10', 'M18 7h2', 'M4 17h2', 'M10 17h10', 'M16 5v4', 'M8 15v4'],
  icons: ['M12 3.8 15 9.5H9Z', 'M5 13.5h6v6H5Z', 'M16.5 19.5a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z'],
  menus: ['M5 5h14v4H5Z', 'M5 11h14v4H5Z', 'M5 17h9v2.5H5Z'],
  buttons: ['M8 8h8a4 4 0 0 1 0 8H8a4 4 0 0 1 0-8Z', 'M8.5 12h7'],
  gradient: ['M4 5h16v14H4Z', 'M4 19 20 5', 'M4 13 12 5', 'M12 19l8-8'],
  designs: ['M6.5 3.8h11v16.4L12 16.6l-5.5 3.6Z'],
  chevron: ['M6 9.5l6 6 6-6'],
  compare: ['M4 5h7v14H4Z', 'M13 5h7v14h-7Z'],
};

/**
 * One of the app's line icons. Decorative unless a label is given (then it is an image with that name).
 *
 * @example
 * <Glyph name="home" size={20} />
 */
export function Glyph({ name, size = 22, label }: { name: GlyphName; size?: number; label?: string }) {
  return (
    <svg
      className="glyph"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...(label === undefined ? { 'aria-hidden': true } : { role: 'img', 'aria-label': label })}
    >
      {PATHS[name].map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}
