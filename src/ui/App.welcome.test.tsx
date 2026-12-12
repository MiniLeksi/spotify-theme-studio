// @vitest-environment jsdom
// The welcome inside the app (I-008 U-04): shown on open, skippable, switchable in Settings.
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createFakeAdapters } from '../adapters/fake';
import { createFakeWindow } from '../adapters/windowControls';
import { App } from './App';
import { SETTINGS_TEXT, WELCOME_TEXT } from './messages';

beforeEach(() => {
  window.localStorage.clear();
});
afterEach(cleanup);

const open = async () => {
  render(<App adapters={createFakeAdapters()} window={createFakeWindow()} />);
  await screen.findByText('Spicetify 2.46.7');
};
const welcome = () => screen.queryByRole('region', { name: WELCOME_TEXT.label });

describe('welcome in the app', () => {
  it('greets "Welcome Johnny" when the app opens', async () => {
    await open();
    expect(welcome()?.textContent).toContain('Welcome Johnny');
  });

  it('greets with the name typed in Settings the next time, even after "back to the original look"', async () => {
    await open();
    fireEvent.click(screen.getByRole('button', { name: SETTINGS_TEXT.open }));
    fireEvent.change(screen.getByRole('textbox', { name: SETTINGS_TEXT.callMe }), { target: { value: 'DJ Duck' } });
    fireEvent.click(screen.getByRole('button', { name: SETTINGS_TEXT.reset }));
    cleanup();
    await open();
    expect(welcome()?.textContent).toContain('Welcome DJ Duck');
  });

  it('a click anywhere skips it, and it stays gone', async () => {
    await open();
    fireEvent.pointerDown(document.body);
    expect(welcome()).toBeNull();
  });

  it('the Settings switch turns it off for the next start', async () => {
    await open();
    fireEvent.click(screen.getByRole('button', { name: SETTINGS_TEXT.open }));
    fireEvent.click(screen.getByRole('checkbox', { name: SETTINGS_TEXT.welcome }));
    cleanup();
    await open();
    expect(welcome()).toBeNull();
  });

  it('without a shell window (the small UI tests) there is no welcome', async () => {
    render(<App adapters={createFakeAdapters()} />);
    await screen.findByText('Spicetify 2.46.7');
    expect(welcome()).toBeNull();
  });
});
