// @vitest-environment jsdom
// The look-alike shows the owner's chosen icons without a Spotify restart (owner, 2026-12-11).
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { ICON_CATALOGUE, ICON_IDS, type IconId } from '../engine/icons';
import { schemeFromSeed } from '../engine/scheme';
import { iconDataUri, iconsFromPack, previewIcons } from './iconPacks';
import { SpotifyPreview } from './SpotifyPreview';

afterEach(cleanup);

const colours = schemeFromSeed('#1db954', 'dark').colours;
const slot = (id: IconId) => [...screen.getByTestId('preview').querySelectorAll(`[data-icon="${id}"]`)];

describe('the preview draws the chosen icons', () => {
  it('has a place for every icon that can be drawn in Spotify, with a plain stand-in when none is chosen', () => {
    render(<SpotifyPreview colours={colours} />);
    for (const id of ICON_IDS) {
      // Not drawable in the desktop Spotify, so not shown: the logo is drawn by the web player alone.
      if (ICON_CATALOGUE[id].selectors.length === 0 || id === 'logo') continue;
      expect(slot(id).length, id).toBeGreaterThan(0);
      expect(
        slot(id).every((el) => !el.hasAttribute('data-custom')),
        id,
      ).toBe(true);
    }
  });

  it('draws a chosen icon in every place it appears, as a stencil in the button colour', () => {
    const icons = previewIcons(iconsFromPack('bold'), {});
    render(<SpotifyPreview colours={colours} icons={icons} />);
    const hearts = slot('heart');
    expect(hearts.length).toBeGreaterThan(0);
    for (const heart of hearts) {
      expect(heart.getAttribute('data-custom')).toBe('mask');
      expect((heart as HTMLElement).style.getPropertyValue('--ico')).toBe(`url("${iconDataUri('bold', 'heart')}")`);
      expect(heart.textContent).toBe('');
    }
  });

  it('draws a picture-mode icon as it is, and leaves the other icons alone', () => {
    const uri = 'data:image/png;base64,AAAA';
    render(<SpotifyPreview colours={colours} icons={{ play: { uri, mode: 'picture' } }} />);
    for (const play of slot('play')) expect(play.getAttribute('data-custom')).toBe('picture');
    for (const next of slot('next')) expect(next.hasAttribute('data-custom')).toBe(false);
  });
});
