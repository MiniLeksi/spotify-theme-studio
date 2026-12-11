// A star toggle (I-009 U-03): a real button, so the keyboard (Tab, Space, Enter) and screen readers work.

/**
 * @example
 * <Star on={fav} onLabel="Remove Fraunces from favourites" offLabel="Add Fraunces to favourites" onToggle={flip} />
 */
export function Star({
  on,
  onLabel,
  offLabel,
  onToggle,
}: {
  on: boolean;
  /** What the button says while the item is starred (it removes the star). */
  onLabel: string;
  /** What the button says while the item is not starred (it adds the star). */
  offLabel: string;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      className={on ? 'star star-on' : 'star'}
      aria-pressed={on}
      aria-label={on ? onLabel : offLabel}
      onClick={onToggle}
    >
      <span aria-hidden="true">{on ? '★' : '☆'}</span>
    </button>
  );
}
