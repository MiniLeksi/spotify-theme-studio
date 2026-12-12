// @vitest-environment jsdom
// The app's own settings (I-008 U-02): choose a theme, text size and font; the window follows and remembers.
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createFakeAdapters } from '../adapters/fake';
import { App } from './App';
import { APP_THEMES } from './appSettings';
import { ERROR_MESSAGES, SETTINGS_TEXT as T } from './messages';

beforeEach(() => {
  window.localStorage.clear();
  document.documentElement.removeAttribute('style');
});
afterEach(cleanup);

async function openSettings() {
  render(<App adapters={createFakeAdapters()} />);
  await screen.findByText('Spicetify 2.46.7');
  fireEvent.click(screen.getByRole('button', { name: T.open }));
}

const root = () => document.documentElement.style;

describe('Settings screen: one panel per setting (owner, 2026-12-12)', () => {
  it('each setting is its own named panel holding only its own choices', async () => {
    await openSettings();
    const panel = (name: string) => screen.getByRole('group', { name });
    const names = [T.theme, T.textSize, T.zoom, T.font, T.extras, T.button];
    for (const name of names) expect(panel(name).classList.contains('setting-panel')).toBe(true);
    expect(document.querySelectorAll('.settings .setting-panel')).toHaveLength(names.length);
    expect(within(panel(T.theme)).getAllByRole('radio')).toHaveLength(APP_THEMES.length);
    expect(within(panel(T.textSize)).getAllByRole('radio')).toHaveLength(3);
    expect(within(panel(T.zoom)).getAllByRole('button').length).toBeGreaterThanOrEqual(4);
    expect(within(panel(T.font)).getAllByRole('radio')).toHaveLength(4);
    expect(within(panel(T.extras)).getAllByRole('checkbox')).toHaveLength(2);
  });

  it('the choices of a panel are listed one under the other (a list, not a row)', async () => {
    await openSettings();
    expect(document.querySelectorAll('.settings .setting-options')).toHaveLength(6);
  });
});

describe('Settings screen', () => {
  it('lists every app theme, three text sizes and the fonts as radio choices', async () => {
    await openSettings();
    for (const theme of APP_THEMES) expect(screen.getByRole('radio', { name: new RegExp(theme.name) })).toBeTruthy();
    expect(screen.getAllByRole('radio', { name: /^(Small|Medium|Large)$/ })).toHaveLength(3);
    expect(screen.getAllByRole('radio').length).toBeGreaterThanOrEqual(APP_THEMES.length + 3 + 4);
  });

  it('starts in the original look', async () => {
    await openSettings();
    expect(root().getPropertyValue('--desk-800')).toBe('#202226');
    expect(root().getPropertyValue('--text-scale')).toBe('1');
  });

  it('picking a theme repaints the window at once', async () => {
    await openSettings();
    fireEvent.click(screen.getByRole('radio', { name: /Crypt/ }));
    expect(root().getPropertyValue('--desk-800')).toBe(APP_THEMES.find((t) => t.id === 'crypt')?.colours.desk800);
  });

  it('picking a text size and a font changes the variables', async () => {
    await openSettings();
    fireEvent.click(screen.getByRole('radio', { name: 'Large' }));
    expect(root().getPropertyValue('--text-scale')).toBe('1.2');
    fireEvent.click(screen.getByRole('radio', { name: /Palatino/ }));
    expect(root().getPropertyValue('--text')).toMatch(/Palatino/);
  });

  it('remembers the choice: a new window opens with it', async () => {
    await openSettings();
    fireEvent.click(screen.getByRole('radio', { name: /Blood moon/ }));
    cleanup();
    document.documentElement.removeAttribute('style');
    render(<App adapters={createFakeAdapters()} />);
    await screen.findByText('Spicetify 2.46.7');
    expect(root().getPropertyValue('--desk-800')).toBe(APP_THEMES.find((t) => t.id === 'blood-moon')?.colours.desk800);
  });

  it('"Back to the original look" resets all three', async () => {
    await openSettings();
    fireEvent.click(screen.getByRole('radio', { name: /Crypt/ }));
    fireEvent.click(screen.getByRole('radio', { name: 'Large' }));
    fireEvent.click(screen.getByRole('button', { name: T.reset }));
    expect(root().getPropertyValue('--desk-800')).toBe('#202226');
    expect(root().getPropertyValue('--text-scale')).toBe('1');
  });

  it('the Settings button toggles back to the colour screen', async () => {
    await openSettings();
    expect(screen.getByRole('heading', { name: T.title })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: T.open }));
    expect(screen.queryByRole('heading', { name: T.title })).toBeNull();
  });
});

describe('the Morphfy JS Atelier button in Spotify (I-008 U-07)', () => {
  async function open(fake = createFakeAdapters()) {
    render(<App adapters={fake} start="settings" />);
    await screen.findByText('Spicetify 2.46.7');
    return { fake, panel: () => within(screen.getByRole('group', { name: T.button })) };
  }
  const asked = (fake: ReturnType<typeof createFakeAdapters>) =>
    fake.calls.map((c) => c.method).filter((m) => m === 'addSpotifyButton' || m === 'removeSpotifyButton');

  it('starts off and says Spotify will restart', async () => {
    const { fake, panel } = await open();
    expect(await panel().findByRole('button', { name: T.buttonAdd })).toBeTruthy();
    expect(panel().getByText(T.buttonHint)).toBeTruthy();
    expect(asked(fake)).toEqual([]);
  });

  it('one click adds it, one click takes it out again', async () => {
    const { fake, panel } = await open();
    fireEvent.click(await panel().findByRole('button', { name: T.buttonAdd }));
    fireEvent.click(await panel().findByRole('button', { name: T.buttonRemove }));
    expect(await panel().findByRole('button', { name: T.buttonAdd })).toBeTruthy();
    expect(asked(fake)).toEqual(['addSpotifyButton', 'removeSpotifyButton']);
  });

  it('says what went wrong and stays off', async () => {
    const { fake, panel } = await open();
    fake.fail('addSpotifyButton', { kind: 'apply-failed', detail: 'Spotify version not supported' });
    fireEvent.click(await panel().findByRole('button', { name: T.buttonAdd }));
    const said = (await panel().findByRole('alert')).textContent;
    expect(said).toContain(ERROR_MESSAGES['apply-failed'].message);
    expect(said).not.toContain('Spotify version not supported'); // the technical words stay in the log
    expect(panel().getByRole('button', { name: T.buttonAdd })).toBeTruthy();
  });
});
