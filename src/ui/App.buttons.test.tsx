// @vitest-environment jsdom
// The Buttons menu (I-016, ADR-0022): per group of Spotify's buttons pick Solid or Glass, see it in the look-alike, apply it,
// save it and come back to it. Solid everywhere leaves a design exactly as it was.
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createFakeAdapters, type FakeAdapters } from '../adapters/fake';
import { App } from './App';
import { BUTTONS_TEXT as B, DESIGNS_TEXT as D, TEXT } from './messages';
import { openScreen } from './navigate.testkit';

beforeEach(() => {
  window.localStorage.clear();
});
afterEach(cleanup);

async function open(fake: FakeAdapters = createFakeAdapters()) {
  render(<App adapters={fake} start="buttons" />);
  await screen.findByText('Spicetify 2.46.7');
  return fake;
}
const ui = () => within(screen.getByRole('region', { name: B.title }));
const choice = (group: string, style: string) =>
  within(ui().getByRole('group', { name: group })).getByRole<HTMLInputElement>('radio', { name: style });
/** The look-alike elements of a group that are drawn as glass. */
const glassed = (group: string) => document.querySelectorAll(`[data-testid="preview"] [data-glass-button="${group}"]`);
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
const GROUPS = [B.groups['top-bar'], B.groups.library, B.groups.player];

describe('Buttons menu', () => {
  it('has a Solid / Glass / Tinted choice for the top bar, the library and the player, all Solid, with no sliders', async () => {
    await open();
    for (const group of GROUPS) {
      expect(choice(group, B.styles.solid).checked).toBe(true);
      expect(choice(group, B.styles.glass).checked).toBe(false);
      expect(choice(group, B.styles.tinted).checked).toBe(false);
    }
    expect(ui().queryByRole('slider')).toBeNull();
    for (const group of ['top-bar', 'library', 'player']) expect(glassed(group)).toHaveLength(0);
  });

  it('the look-alike has the buttons the owner means: Home, search, + Create, library filters and player buttons', async () => {
    await open();
    const preview = within(screen.getByTestId('preview'));
    expect(preview.getByText(new RegExp(B.preview.create))).toBeTruthy();
    for (const filter of B.preview.filters) expect(preview.getByText(filter)).toBeTruthy();
  });

  it('Glass for one group turns only that group to glass in the look-alike, and shows See-through and Blur', async () => {
    await open();
    fireEvent.click(choice(B.groups.library, B.styles.glass));
    expect(glassed('library').length).toBeGreaterThanOrEqual(3); // + Create and the filters
    expect(glassed('top-bar')).toHaveLength(0);
    expect(glassed('player')).toHaveLength(0);
    expect((glassed('library')[0] as HTMLElement).style.backdropFilter).toBe('blur(14px)');
    expect(ui().getByRole('slider', { name: new RegExp(B.clarity) })).toBeTruthy();
    fireEvent.change(ui().getByRole('slider', { name: new RegExp(B.blur) }), { target: { value: '30' } });
    expect((glassed('library')[0] as HTMLElement).style.backdropFilter).toBe('blur(30px)');
  });

  it('the player buttons and the top bar turn to glass too, and back to Solid again', async () => {
    await open();
    fireEvent.click(choice(B.groups.player, B.styles.glass));
    fireEvent.click(choice(B.groups['top-bar'], B.styles.glass));
    expect(glassed('player').length).toBeGreaterThanOrEqual(5); // shuffle, back, play, forward, repeat
    expect(glassed('top-bar').length).toBeGreaterThanOrEqual(2); // Home and search
    fireEvent.click(choice(B.groups.player, B.styles.solid));
    fireEvent.click(choice(B.groups['top-bar'], B.styles.solid));
    expect(glassed('player')).toHaveLength(0);
    expect(ui().queryByRole('slider')).toBeNull();
  });

  it('Tinted washes that group with the accent, has no Blur slider, and takes over from Glass', async () => {
    await open();
    const tintedIn = (group: string) =>
      document.querySelectorAll<HTMLElement>(`[data-testid="preview"] [data-tinted-button="${group}"]`);
    fireEvent.click(choice(B.groups.library, B.styles.glass));
    fireEvent.click(choice(B.groups.library, B.styles.tinted));
    expect(glassed('library')).toHaveLength(0);
    expect(tintedIn('library').length).toBeGreaterThanOrEqual(3);
    expect(tintedIn('library')[0]?.style.backgroundImage).toContain('linear-gradient');
    expect(tintedIn('library')[0]?.style.backdropFilter).toBeFalsy();
    expect(ui().getByRole('slider', { name: new RegExp(B.clarity) })).toBeTruthy();
    expect(ui().queryByRole('slider', { name: new RegExp(B.blur) })).toBeNull();
    fireEvent.click(choice(B.groups.library, B.styles.solid));
    expect(tintedIn('library')).toHaveLength(0);
    expect(ui().queryByRole('slider')).toBeNull();
  });

  it('Apply writes the tinted rules, and a saved design comes back tinted', async () => {
    const fake = await open();
    fireEvent.click(choice(B.groups.player, B.styles.tinted));
    await applyNow(fake);
    expect(appliedCss(fake)).toContain('/* 7c. Tinted buttons');
    expect(
      document.getElementById(screen.getByRole('button', { name: B.title }).getAttribute('aria-describedby') ?? '')
        ?.textContent,
    ).toBe(B.summary([], ['player']));
    openScreen(D.nav);
    fireEvent.change(screen.getByRole('textbox', { name: D.nameLabel }), { target: { value: 'Washed' } });
    fireEvent.click(screen.getByRole('button', { name: D.save }));
    await screen.findByText(D.saved('Washed'));
    openScreen(B.nav);
    fireEvent.click(choice(B.groups.player, B.styles.solid));
    openScreen(D.nav);
    fireEvent.click(within(screen.getByRole('listitem', { name: 'Washed' })).getByRole('button', { name: D.edit }));
    openScreen(B.nav);
    expect(choice(B.groups.player, B.styles.tinted).checked).toBe(true);
  });

  it('Apply writes the glass button rules into Spotify’s file; all Solid writes none', async () => {
    const fake = await open();
    await applyNow(fake);
    expect(appliedCss(fake)).not.toContain('Glass buttons');
    fireEvent.click(choice(B.groups.player, B.styles.glass));
    await applyNow(fake);
    expect(appliedCss(fake)).toContain('/* 7c. Glass buttons');
    expect(appliedCss(fake)).toContain('control-button-shuffle');
    fireEvent.click(choice(B.groups.player, B.styles.solid));
    await applyNow(fake);
    expect(appliedCss(fake)).not.toContain('Glass buttons');
  });

  it('a folded menu says what is glass', async () => {
    await open();
    fireEvent.click(choice(B.groups.player, B.styles.glass));
    const header = screen.getByRole('button', { name: B.title });
    const summary = header.getAttribute('aria-describedby');
    expect(document.getElementById(summary ?? '')?.textContent).toBe(B.summary(['player']));
  });

  it('saved designs keep their button look, editing one brings it back, and Solid really removes it', async () => {
    const fake = await open();
    fireEvent.click(choice(B.groups.library, B.styles.glass));
    openScreen(D.nav);
    fireEvent.change(screen.getByRole('textbox', { name: D.nameLabel }), { target: { value: 'Pills' } });
    fireEvent.click(screen.getByRole('button', { name: D.save }));
    await screen.findByText(D.saved('Pills'));
    const saved = fake.calls.findLast((c) => c.method === 'saveDesign');
    expect(saved?.method === 'saveDesign' && saved.json).toContain('"glass"');

    openScreen(B.nav);
    fireEvent.click(choice(B.groups.library, B.styles.solid));
    openScreen(D.nav);
    fireEvent.click(within(screen.getByRole('listitem', { name: 'Pills' })).getByRole('button', { name: D.edit }));
    openScreen(B.nav);
    expect(choice(B.groups.library, B.styles.glass).checked).toBe(true);
    fireEvent.click(choice(B.groups.library, B.styles.solid));
    await applyNow(fake);
    expect(appliedCss(fake)).not.toContain('Glass buttons');
  });
});
