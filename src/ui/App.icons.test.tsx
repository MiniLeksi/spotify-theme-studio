// @vitest-environment jsdom
// The Icons screen (I-007 U-02): pick a pack, switch single icons, apply, save, and come back to it.
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createFakeAdapters, type FakeAdapters } from '../adapters/fake';
import { ICON_CATALOGUE, ICON_IDS, ICONS } from '../engine/icons';
import { App } from './App';
import { DESIGNS_TEXT as D, ICONS_TEXT as I, TEXT } from './messages';

beforeEach(() => {
  window.localStorage.clear();
});
afterEach(cleanup);

async function open(fake: FakeAdapters = createFakeAdapters()) {
  render(<App adapters={fake} start="icons" />);
  await screen.findByText('Spicetify 2.46.7');
  return fake;
}
const screenUi = () => within(screen.getByRole('region', { name: I.title }));
const pack = (name: string) => screenUi().getByRole('radio', { name });
const appliedCss = (fake: FakeAdapters) => {
  const call = fake.calls.findLast((c) => c.method === 'applyTheme');
  return call?.method === 'applyTheme' ? call.files.userCss : '';
};
async function applyNow(fake: FakeAdapters) {
  const before = fake.calls.filter((c) => c.method === 'applyTheme').length;
  fireEvent.click(screen.getByRole('button', { name: TEXT.apply }));
  await waitFor(() => {
    expect(fake.calls.filter((c) => c.method === 'applyTheme').length).toBe(before + 1);
  });
}

describe('Icons screen', () => {
  it('offers Original Spotify and three packs, starting on the original', async () => {
    await open();
    expect(pack(I.original).getAttribute('aria-checked')).toBe('true');
    for (const name of ['Rounded', 'Bold', 'Solid']) expect(pack(name).getAttribute('aria-checked')).toBe('false');
  });

  it('lists every icon by its plain name, and says which one this Spotify cannot show', async () => {
    await open();
    for (const id of ICON_IDS) expect(screenUi().getByText(ICONS[id])).toBeTruthy();
    const unavailable = ICON_IDS.filter((id) => ICON_CATALOGUE[id].selectors.length === 0);
    expect(unavailable).toEqual(['now-playing-view']);
    expect(screenUi().getAllByText(I.unavailable)).toHaveLength(1);
  });

  it('picking a pack and pressing Apply draws every available icon from it, in the stencil style', async () => {
    const fake = await open();
    fireEvent.click(pack('Bold'));
    expect(pack('Bold').getAttribute('aria-checked')).toBe('true');
    await applyNow(fake);
    const css = appliedCss(fake);
    expect(css).toContain('10. Icons');
    expect(css).toMatch(/mask: url\("data:image\/svg\+xml;base64,/);
    expect(css).toContain('/* Play */');
    expect(css).toContain('/* Volume */');
  });

  it('Original Spotify takes every icon back out', async () => {
    const fake = await open();
    fireEvent.click(pack('Solid'));
    fireEvent.click(pack(I.original));
    await applyNow(fake);
    expect(appliedCss(fake)).not.toContain('10. Icons');
  });

  it('a single icon can be switched back to the original while the rest keep the pack', async () => {
    const fake = await open();
    fireEvent.click(pack('Rounded'));
    fireEvent.click(screenUi().getByRole('checkbox', { name: I.switchOn(ICONS.play) }));
    await applyNow(fake);
    const css = appliedCss(fake);
    expect(css).not.toContain('/* Play */');
    expect(css).toContain('/* Pause */');
  });

  it('a mix of packs shows as "Your own mix" with no pack selected', async () => {
    await open();
    fireEvent.click(pack('Rounded'));
    fireEvent.click(screenUi().getByRole('checkbox', { name: I.switchOn(ICONS.play) }));
    expect(screenUi().getByText(I.mixed)).toBeTruthy();
    for (const name of [I.original, 'Rounded', 'Bold', 'Solid']) {
      expect(pack(name).getAttribute('aria-checked')).toBe('false');
    }
  });

  it('saved designs keep their icons, and editing one brings them back', async () => {
    const fake = await open();
    fireEvent.click(pack('Solid'));
    fireEvent.click(screen.getByRole('button', { name: D.nav }));
    fireEvent.change(screen.getByRole('textbox', { name: D.nameLabel }), { target: { value: 'Chunky' } });
    fireEvent.click(screen.getByRole('button', { name: D.save }));
    await screen.findByText(D.saved('Chunky'));
    const saved = fake.calls.findLast((c) => c.method === 'saveDesign');
    expect(saved?.method === 'saveDesign' && saved.json).toContain('pack:solid/play');

    fireEvent.click(screen.getByRole('button', { name: /^Icons$/ }));
    fireEvent.click(pack(I.original));
    fireEvent.click(screen.getByRole('button', { name: D.nav }));
    fireEvent.click(within(screen.getByRole('listitem', { name: 'Chunky' })).getByRole('button', { name: D.edit }));
    fireEvent.click(await screen.findByRole('button', { name: /^Icons$/ }));
    expect(pack('Solid').getAttribute('aria-checked')).toBe('true');
  });
});
