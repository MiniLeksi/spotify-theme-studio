// @vitest-environment jsdom
// "Spotify updated" banner (I-005 U-01): an update wipes Spicetify's changes, so the app notices a new Spotify version
// since the last apply and offers a one-click re-apply.
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createFakeAdapters, HEALTHY_ENVIRONMENT } from '../adapters/fake';
import { App } from './App';
import { UPDATED_TEXT as U } from './messages';
import { serialiseTheme } from '../engine/theme';
import { oneColourDesign } from './design';

beforeEach(() => {
  window.localStorage.clear();
});
afterEach(cleanup);

const NEWER = { ...HEALTHY_ENVIRONMENT, spotifyVersion: '1.3.14.3000.gnewer' };
const OLD = HEALTHY_ENVIRONMENT.spotifyVersion;

function rememberDesign(id: string) {
  const theme = { ...oneColourDesign({ seed: '#1db954', mode: 'dark' }, new Date().toISOString()), id };
  window.localStorage.setItem('theme-studio.last-applied', serialiseTheme(theme));
  return theme;
}

describe('Spotify updated banner', () => {
  it('shows when the Spotify version is not the one the last apply was made on, and re-applies in one click', async () => {
    const theme = rememberDesign('night-drive-3f2a');
    const fake = createFakeAdapters(NEWER, { id: theme.id, spotifyVersion: OLD });
    render(<App adapters={fake} />);
    expect(await screen.findByText(U.title)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: U.reapply }));
    await waitFor(() => {
      expect(fake.calls.some((c) => c.method === 'applyTheme' && c.id === theme.id)).toBe(true);
    });
    await waitFor(() => {
      expect(screen.queryByText(U.title)).toBeNull();
    });
  });

  it('is not shown when the versions match, nothing was applied yet, or a version is unknown', async () => {
    for (const [env, last] of [
      [HEALTHY_ENVIRONMENT, { id: 'a-0001', spotifyVersion: OLD }],
      [NEWER, null],
      [NEWER, { id: 'a-0001', spotifyVersion: null }],
      [
        { ...NEWER, spotifyVersion: null },
        { id: 'a-0001', spotifyVersion: OLD },
      ],
    ] as const) {
      const fake = createFakeAdapters(env, last);
      render(<App adapters={fake} />);
      await screen.findByText('Spicetify 2.46.7');
      await waitFor(() => {
        expect(fake.calls.some((c) => c.method === 'readLastApply')).toBe(true);
      });
      expect(screen.queryByText(U.title)).toBeNull();
      cleanup();
    }
  });

  it('without a remembered design it asks the owner to pick one and Apply, with no Re-apply button', async () => {
    const fake = createFakeAdapters(NEWER, { id: 'night-drive-3f2a', spotifyVersion: OLD });
    render(<App adapters={fake} />);
    expect(await screen.findByText(U.title)).toBeTruthy();
    expect(screen.queryByRole('button', { name: U.reapply })).toBeNull();
    expect(screen.getByText(new RegExp(U.noDesign))).toBeTruthy();
  });
});
