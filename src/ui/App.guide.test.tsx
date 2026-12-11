// @vitest-environment jsdom
// Environment guide (I-005 U-04): when Spotify or Spicetify isn't ready, a friendly full-screen guide shows the steps.
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createFakeAdapters, HEALTHY_ENVIRONMENT } from '../adapters/fake';
import type { Environment } from '../adapters';
import { App } from './App';
import { GUIDE_TEXT as G, SPICETIFY_INSTALL_COMMAND } from './messages';

beforeEach(() => {
  window.localStorage.clear();
});
afterEach(cleanup);

const guide = () => screen.queryByRole('region', { name: G.title });
async function open(environment: Environment) {
  const fake = createFakeAdapters(environment);
  render(<App adapters={fake} />);
  return fake;
}

describe('environment guide', () => {
  it('is not shown on a healthy PC', async () => {
    await open(HEALTHY_ENVIRONMENT);
    await screen.findByText('Spicetify 2.46.7');
    expect(guide()).toBeNull();
  });

  it('Spicetify missing: numbered steps with the install command and a Copy button', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    await open({ ...HEALTHY_ENVIRONMENT, spicetifyVersion: null });
    const inGuide = within(await screen.findByRole('region', { name: G.title }));
    expect(inGuide.getByText(G.spicetifyHeading)).toBeTruthy();
    expect(inGuide.getByText(SPICETIFY_INSTALL_COMMAND)).toBeTruthy();
    fireEvent.click(inGuide.getByRole('button', { name: G.copy }));
    await waitFor(() => {
      expect(writeText).toHaveBeenCalledWith(SPICETIFY_INSTALL_COMMAND);
    });
    expect(await inGuide.findByRole('button', { name: G.copied })).toBeTruthy();
  });

  it('Store Spotify: explains the switch to the desktop version (the owner does it, never the app)', async () => {
    await open({ ...HEALTHY_ENVIRONMENT, spotify: 'store' });
    expect(await screen.findByText(G.storeHeading)).toBeTruthy();
    expect(screen.getByText(new RegExp('spotify.com/download'))).toBeTruthy();
  });

  it('no Spotify at all: says to install it from spotify.com', async () => {
    await open({ spotify: 'missing', spotifyVersion: null, spicetifyVersion: null });
    expect(await screen.findByText(G.missingHeading)).toBeTruthy();
    expect(screen.getByText(G.spicetifyHeading)).toBeTruthy();
  });

  it('"Check again" looks at the PC again and the guide goes away once it is fixed', async () => {
    const broken = { ...HEALTHY_ENVIRONMENT, spicetifyVersion: null };
    const fake = createFakeAdapters(broken);
    render(<App adapters={fake} />);
    await screen.findByRole('region', { name: G.title });
    const checks = () => fake.calls.filter((c) => c.method === 'detectEnvironment').length;
    const before = checks();
    // The "PC" is fixed between the two checks.
    Object.assign(broken, HEALTHY_ENVIRONMENT);
    fireEvent.click(screen.getByRole('button', { name: G.checkAgain }));
    await waitFor(() => {
      expect(checks()).toBe(before + 1);
      expect(guide()).toBeNull();
    });
  });

  it('"Continue without applying" lets the owner keep designing, and Apply stays off', async () => {
    await open({ ...HEALTHY_ENVIRONMENT, spicetifyVersion: null });
    await screen.findByRole('region', { name: G.title });
    fireEvent.click(screen.getByRole('button', { name: G.continue }));
    expect(guide()).toBeNull();
    expect((screen.getByRole('button', { name: 'Apply' }) as HTMLButtonElement).disabled).toBe(true);
  });
});
