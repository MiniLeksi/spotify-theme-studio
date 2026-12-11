// @vitest-environment jsdom
// The Home screen and the top bar after the 2026-12-12 refresh (I-014): the bar holds only a house icon, the app name and a settings
// icon; every screen is reached from Home's tiles; Home has no big Apply button, and re-applying the last design reports on Home itself.
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createFakeAdapters } from '../adapters/fake';
import { App } from './App';
import { HOME_TEXT, TEXT } from './messages';

beforeEach(() => {
  window.localStorage.clear();
});
afterEach(cleanup);

async function open(start: 'colour' | 'home' = 'home') {
  const fake = createFakeAdapters();
  render(<App adapters={fake} start={start} />);
  await screen.findByText('Spicetify 2.46.7');
  return fake;
}
const bar = () => within(document.querySelector<HTMLElement>('header.strip-top') as HTMLElement);
const TILES = ['One colour', 'Photo', 'Templates', 'Part editor', 'Icons', 'Menus', 'My designs'];

describe('top bar', () => {
  it('holds a house icon, the app name and a settings icon, and nothing else to click', async () => {
    await open();
    const buttons = bar().getAllByRole('button');
    expect(buttons.map((b) => b.getAttribute('aria-label'))).toEqual([HOME_TEXT.nav, 'Settings']);
    for (const tile of TILES) expect(bar().queryByRole('button', { name: tile })).toBeNull();
  });

  it('has no green dot beside the name', async () => {
    await open();
    expect(document.querySelector('header.strip-top .led')).toBeNull();
  });

  it('the house icon is on the left of the name and the settings icon on the right', async () => {
    await open();
    const order = Array.from(document.querySelectorAll('header.strip-top > *')).map(
      (el) => el.getAttribute('aria-label') ?? el.tagName,
    );
    expect(order[0]).toBe(HOME_TEXT.nav);
    expect(order[order.length - 1]).toBe('Settings');
    expect(order).toContain('H1');
  });

  it('the house returns from any screen, and the gear opens and closes Settings', async () => {
    await open('colour');
    fireEvent.click(bar().getByRole('button', { name: HOME_TEXT.nav }));
    expect(screen.getByRole('heading', { name: HOME_TEXT.title })).toBeTruthy();
    fireEvent.click(bar().getByRole('button', { name: 'Settings' }));
    expect(screen.queryByRole('heading', { name: HOME_TEXT.title })).toBeNull();
    fireEvent.click(bar().getByRole('button', { name: 'Settings' }));
    expect(screen.getByRole('heading', { name: HOME_TEXT.title })).toBeTruthy();
  });
});

describe('Home', () => {
  it('has a tile for every screen the bar used to hold, and each one opens its screen', async () => {
    await open();
    const home = within(screen.getByRole('region', { name: HOME_TEXT.title }));
    for (const tile of TILES) expect(home.getByRole('button', { name: tile })).toBeTruthy();
    fireEvent.click(home.getByRole('button', { name: 'Icons' }));
    expect(screen.getByRole('region', { name: /icons/i })).toBeTruthy();
    fireEvent.click(bar().getByRole('button', { name: HOME_TEXT.nav }));
    fireEvent.click(screen.getByRole('button', { name: 'Menus' }));
    expect(screen.getByRole('region', { name: 'Menus' })).toBeTruthy();
  });

  it('has no big Apply button, while the screens that make a design still do', async () => {
    await open();
    expect(screen.queryByRole('button', { name: TEXT.apply })).toBeNull();
    expect(document.querySelector('.apply-area')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'One colour' }));
    expect(screen.getByRole('button', { name: TEXT.apply })).toBeTruthy();
  });

  it('re-applying the last design reports the result on Home itself', async () => {
    const fake = await open('colour');
    fireEvent.click(screen.getByRole('button', { name: TEXT.apply }));
    await waitFor(() => {
      expect(fake.calls.some((c) => c.method === 'applyTheme')).toBe(true);
    });
    fireEvent.click(bar().getByRole('button', { name: HOME_TEXT.nav }));
    const home = within(screen.getByRole('region', { name: HOME_TEXT.title }));
    fireEvent.click(await home.findByRole('button', { name: HOME_TEXT.applyAgain }));
    expect(await home.findByText(TEXT.applied)).toBeTruthy();
  });
});
