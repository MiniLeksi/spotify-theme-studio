// @vitest-environment jsdom
// The One-colour screen with the fake PC (architecture.md, "Test seams"): what the owner sees and what the app asks the PC to do.
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createFakeAdapters, HEALTHY_ENVIRONMENT } from '../adapters/fake';
import { App } from './App';
import { GUIDE_TEXT, HOME_TEXT, SPICETIFY_INSTALL_COMMAND, TEXT } from './messages';
import { homeTile } from './navigate.testkit';

afterEach(cleanup);

/** One colour from a color.ini, as `#rrggbb` (lines look like `button             = ff7a1a`). */
function iniColour(ini: string, role: string): string | undefined {
  const line = ini.split('\n').find((l) => l.split('=')[0]?.trim() === role);
  return line === undefined ? undefined : `#${line.split('=')[1]?.trim() ?? ''}`;
}

function preview(): HTMLElement {
  return screen.getByTestId('preview');
}

function hexField(): HTMLInputElement {
  return screen.getByRole('textbox', { name: TEXT.hexLabel });
}

async function ready(fake = createFakeAdapters()) {
  render(<App adapters={fake} />);
  await screen.findByText('Spicetify 2.46.7');
  return fake;
}

describe('App', () => {
  it('shows the app name as the main heading', async () => {
    await ready();
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Theme Studio');
  });

  it('starts from Spotify green and shows both status lights ready', async () => {
    await ready();
    expect(hexField().value).toBe('1db954');
    expect(screen.getByText('Spotify 1.3.13')).toBeTruthy();
    expect(preview().style.getPropertyValue('--spice-button')).toBe('#1db954');
    expect(screen.getByRole('button', { name: TEXT.apply })).toHaveProperty('disabled', false);
  });

  it('repaints the preview as soon as a colour is typed, with no Apply', async () => {
    const fake = await ready();
    fireEvent.change(hexField(), { target: { value: 'FF7A1A' } });
    expect(preview().style.getPropertyValue('--spice-button')).toBe('#ff7a1a');
    expect(fake.calls.filter((c) => c.method === 'applyTheme')).toEqual([]);
  });

  it('repaints from the colour picker too, and copies the colour into the code field', async () => {
    await ready();
    // Orange needs no readability fix on dark, so it reaches the preview unchanged.
    fireEvent.input(screen.getByLabelText(TEXT.colourPanel, { selector: 'input[type=color]' }), {
      target: { value: '#ff7a1a' },
    });
    expect(preview().style.getPropertyValue('--spice-button')).toBe('#ff7a1a');
    expect(hexField().value).toBe('ff7a1a');
  });

  it('explains a half-typed code and keeps the last good colour', async () => {
    await ready();
    fireEvent.change(hexField(), { target: { value: '1db9' } });
    expect(screen.getByText(TEXT.hexInvalid)).toBeTruthy();
    expect(hexField().getAttribute('aria-invalid')).toBe('true');
    expect(preview().style.getPropertyValue('--spice-button')).toBe('#1db954');
  });

  it('switches the preview to a light Spotify', async () => {
    await ready();
    const darkMain = preview().style.getPropertyValue('--spice-main');
    fireEvent.click(screen.getByRole('radio', { name: TEXT.light }));
    const lightMain = preview().style.getPropertyValue('--spice-main');
    expect(lightMain).not.toBe(darkMain);
    // A light background is light: its first hex digit is high.
    expect(parseInt(lightMain.slice(1, 2), 16)).toBeGreaterThanOrEqual(0xd);
  });

  it('applies the colours shown in the preview and says so in plain words', async () => {
    const fake = await ready();
    fireEvent.change(hexField(), { target: { value: 'ff7a1a' } });
    fireEvent.click(screen.getByRole('button', { name: TEXT.apply }));
    expect(screen.getByRole('status').textContent).toBe(TEXT.applying);
    expect(screen.getByRole('button', { name: TEXT.apply })).toHaveProperty('disabled', true);
    await screen.findByText(TEXT.applied);
    const call = fake.calls.find((c) => c.method === 'applyTheme');
    expect(call?.method === 'applyTheme' && call.id).toBe('one-colour-ff7a1a-da00');
    const ini = call?.method === 'applyTheme' ? call.files.colorIni : '';
    expect(ini.split('\n')).toContain('[one-colour-ff7a1a-da00]');
    expect(iniColour(ini, 'button')).toBe('#ff7a1a');
    expect(iniColour(ini, 'main')).toBe(preview().style.getPropertyValue('--spice-main'));
  });

  it('clears the old result when the colour changes again', async () => {
    await ready();
    fireEvent.click(screen.getByRole('button', { name: TEXT.apply }));
    await screen.findByText(TEXT.applied);
    fireEvent.change(hexField(), { target: { value: '3355ff' } });
    expect(screen.getByRole('status').textContent).toBe('');
  });

  it('explains a failed apply and what to do', async () => {
    const fake = createFakeAdapters();
    fake.fail('applyTheme', { kind: 'spotify-running-locked', detail: 'Access is denied. (os error 5)' });
    await ready(fake);
    fireEvent.click(screen.getByRole('button', { name: TEXT.apply }));
    await screen.findByText(/Spotify was busy with its files\. Close Spotify and press Apply again\./);
    expect(screen.queryByText(/os error/)).toBeNull();
  });

  it('with Spicetify missing, says what to do, offers the command, and cannot apply', async () => {
    const writeText = vi.fn(() => Promise.resolve());
    Object.assign(navigator, { clipboard: { writeText } });
    render(<App adapters={createFakeAdapters({ ...HEALTHY_ENVIRONMENT, spicetifyVersion: null })} />);
    // The guide (I-005 U-04) covers the app first; these checks are about the status bar underneath it.
    fireEvent.click(await screen.findByRole('button', { name: GUIDE_TEXT.continue }));
    await screen.findByText('Spicetify missing');
    expect(screen.getByText(/Open PowerShell, paste this command, press Enter/)).toBeTruthy();
    expect(screen.getByText(SPICETIFY_INSTALL_COMMAND)).toBeTruthy();
    expect(screen.getByRole('button', { name: TEXT.apply })).toHaveProperty('disabled', true);
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: TEXT.copy }));
      await Promise.resolve();
    });
    expect(writeText).toHaveBeenCalledWith(SPICETIFY_INSTALL_COMMAND);
    expect(screen.getByRole('button', { name: TEXT.copied })).toBeTruthy();
  });

  it('says how to copy by hand when Windows refuses the clipboard', async () => {
    Object.assign(navigator, { clipboard: { writeText: () => Promise.reject(new Error('NotAllowedError')) } });
    render(<App adapters={createFakeAdapters({ ...HEALTHY_ENVIRONMENT, spicetifyVersion: null })} />);
    fireEvent.click(await screen.findByRole('button', { name: GUIDE_TEXT.continue }));
    fireEvent.click(await screen.findByRole('button', { name: TEXT.copy }));
    await screen.findByText(TEXT.copyFailed);
  });

  it('never stays stuck on Applying when something unexpected throws', async () => {
    const fake = createFakeAdapters();
    fake.applyTheme = () => Promise.reject(new Error('bridge gone'));
    await ready(fake);
    fireEvent.click(screen.getByRole('button', { name: TEXT.apply }));
    await screen.findByText(/Something unexpected went wrong\./);
    expect(screen.getByRole('button', { name: TEXT.apply })).toHaveProperty('disabled', false);
  });

  it('with the Microsoft Store Spotify, explains why it cannot be themed', async () => {
    render(<App adapters={createFakeAdapters({ ...HEALTHY_ENVIRONMENT, spotify: 'store' })} />);
    await screen.findByText(/Microsoft Store version of Spotify cannot be themed/);
    expect(screen.getByRole('button', { name: TEXT.apply })).toHaveProperty('disabled', true);
  });

  it('says so when the PC check itself fails, and cannot apply', async () => {
    const fake = createFakeAdapters();
    fake.fail('detectEnvironment', { kind: 'unknown', detail: 'boom' });
    render(<App adapters={fake} />);
    await waitFor(() => {
      expect(screen.queryByText(TEXT.checking)).toBeNull();
    });
    expect(screen.getByText(TEXT.checkFailed)).toBeTruthy();
    expect(screen.getByRole('button', { name: TEXT.apply })).toHaveProperty('disabled', true);
  });

  it('checks the PC once, not on every repaint', async () => {
    const fake = await ready();
    fireEvent.change(hexField(), { target: { value: 'ff7a1a' } });
    fireEvent.change(hexField(), { target: { value: '3355ff' } });
    expect(fake.calls.filter((c) => c.method === 'detectEnvironment')).toHaveLength(1);
  });

  it('shows Photo as coming soon; Templates is open', async () => {
    await ready();
    fireEvent.click(screen.getByRole('button', { name: 'Home' }));
    expect(homeTile(TEXT.sources.templates)).toHaveProperty('disabled', false);
    expect(homeTile(TEXT.sources.photo)).toHaveProperty('disabled', true);
    expect(screen.getByText(HOME_TEXT.soon)).toBeTruthy();
  });
});
