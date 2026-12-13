// A small picture of Spotify wearing a design (I-009): the same look-alike as the big preview, drawn at its own size and
// scaled down to fit, so the two can never disagree.

import { useEffect, useRef, useState } from 'react';
import type { Theme } from '../../engine/theme';
import { previewProps } from '../previewProps';
import { SpotifyPreview } from '../SpotifyPreview';

/** The size the look-alike is drawn at before scaling (the same numbers are in app.css, `.design-mini`). */
const WIDTH = 900;

/**
 * @example
 * <DesignPicture theme={theme} photoUri={photoUri} iconFiles={iconFiles} />
 */
export function DesignPicture({
  theme,
  photoUri,
  iconFiles,
}: {
  theme: Theme;
  photoUri?: string | undefined;
  iconFiles: Readonly<Record<string, string>>;
}) {
  const box = useRef<HTMLSpanElement>(null);
  const [scale, setScale] = useState(0.28);
  // Only pictures on screen (or nearly) are drawn: hundreds of whole look-alikes made the menu take seconds. The box keeps
  // its shape either way, so nothing moves. Where that cannot be known (jsdom), the picture is drawn.
  const [near, setNear] = useState(() => typeof IntersectionObserver === 'undefined');
  useEffect(() => {
    const node = box.current;
    if (!node || typeof IntersectionObserver === 'undefined') return;
    const watch = new IntersectionObserver(
      (entries) => {
        setNear(entries.at(-1)?.isIntersecting ?? false);
      },
      { rootMargin: '300px' },
    );
    watch.observe(node);
    return () => {
      watch.disconnect();
    };
  }, []);
  useEffect(() => {
    const node = box.current;
    // jsdom has no ResizeObserver either.
    if (!node || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => {
      // Zero while its menu is folded away: keep the last size.
      if (node.clientWidth > 0) setScale(node.clientWidth / WIDTH);
    });
    observer.observe(node);
    return () => {
      observer.disconnect();
    };
  }, []);

  return (
    <span className="design-mini" ref={box} aria-hidden="true">
      {near && (
        <span className="design-mini-scale" style={{ transform: `scale(${String(scale)})` }}>
          <SpotifyPreview {...previewProps(theme, photoUri, iconFiles)} testId="design-mini" />
        </span>
      )}
    </span>
  );
}
