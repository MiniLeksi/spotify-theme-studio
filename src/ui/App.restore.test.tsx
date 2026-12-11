// @vitest-environment jsdom
// Restore original Spotify (I-005 U-02): one button in My designs, behind a confirmation because it restarts Spotify.
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createFakeAdapters } from '../adapters/fake';
import { App } from './App';
import { DESIGNS_TEXT as D, ERROR_MESSAGES } from './messages';

beforeEach(() => {
  window.localStorage.clear();
});
afterEach(cleanup);

async function open() {
  const fake = createFakeAdapters();
  render(<App adapters={fake} start="designs" />);
  await screen.findByText('Spicetify 2.46.7');
  return fake;
}
const restoreCalls = (fake: ReturnType<typeof createFakeAdapters>) =>
  fake.calls.filter((c) => c.method === 'restoreSpotify').length;

describe('Restore original Spotify', () => {
  it('asks first (it restarts Spotify) and does nothing until the owner says yes', async () => {
    const fake = await open();
    fireEvent.click(screen.getByRole('button', { name: D.restore }));
    expect(screen.getByText(D.restoreAsk)).toBeTruthy();
    expect(restoreCalls(fake)).toBe(0);
    fireEvent.click(screen.getByRole('button', { name: D.restoreNo }));
    expect(screen.queryByText(D.restoreAsk)).toBeNull();
    expect(restoreCalls(fake)).toBe(0);
  });

  it('yes restores through the adapter and says so plainly', async () => {
    const fake = await open();
    fireEvent.click(screen.getByRole('button', { name: D.restore }));
    fireEvent.click(screen.getByRole('button', { name: D.restoreYes }));
    expect(await screen.findByText(D.restored)).toBeTruthy();
    expect(restoreCalls(fake)).toBe(1);
  });

  it('a failure is shown only as its plain message and next step, never the technical detail', async () => {
    const fake = await open();
    fake.fail('restoreSpotify', {
      kind: 'apply-failed',
      detail: 'spicetify restore failed (exit code 1): SECRET-DETAIL',
    });
    fireEvent.click(screen.getByRole('button', { name: D.restore }));
    fireEvent.click(screen.getByRole('button', { name: D.restoreYes }));
    const e = ERROR_MESSAGES['apply-failed'];
    await waitFor(() => {
      expect(screen.getByText(`${e.message} ${e.action}`)).toBeTruthy();
    });
    expect(document.body.textContent).not.toContain('SECRET-DETAIL');
  });
});
