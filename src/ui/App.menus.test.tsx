// @vitest-environment jsdom
// The Menus screen (I-013, ADR-0021): pick Normal / Frosted glass / Tinted, set how see-through and blurred, see it in the look-alike,
// apply it, save it, and come back to it. Normal must leave a design exactly as it was.
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createFakeAdapters, type FakeAdapters } from '../adapters/fake';
import { App } from './App';
import { DESIGNS_TEXT as D, MENUS_TEXT as M, TEXT } from './messages';

beforeEach(() => {
  window.localStorage.clear();
});
afterEach(cleanup);

async function open(fake: FakeAdapters = createFakeAdapters()) {
  render(<App adapters={fake} start="menus" />);
  await screen.findByText('Spicetify 2.46.7');
  return fake;
}
const ui = () => within(screen.getByRole('region', { name: M.title }));
const style = (name: string) => ui().getByRole('radio', { name });
const previewMenu = () => document.querySelector<HTMLElement>('[data-testid="preview"] .sp-menu');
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

describe('Menus screen', () => {
  it('starts on Normal, with no sliders, and the look-alike menu drawn as before', async () => {
    await open();
    expect((style(M.styles.normal) as HTMLInputElement).checked).toBe(true);
    expect(ui().queryByRole('slider')).toBeNull();
    expect(previewMenu()?.getAttribute('data-glass')).toBeNull();
  });

  it('Frosted glass shows See-through and Blur sliders, and the look-alike menu turns see-through with a blur', async () => {
    await open();
    fireEvent.click(style(M.styles.frosted));
    expect(ui().getByRole('slider', { name: new RegExp(M.clarity) })).toBeTruthy();
    expect(ui().getByRole('slider', { name: new RegExp(M.blur) })).toBeTruthy();
    expect(previewMenu()?.getAttribute('data-glass')).toBe('frosted');
    expect(previewMenu()?.style.backdropFilter).toBe('blur(14px)');
  });

  it('Tinted has only the See-through slider (no blur), and washes the menu with the accent', async () => {
    await open();
    fireEvent.click(style(M.styles.tinted));
    expect(ui().getByRole('slider', { name: new RegExp(M.clarity) })).toBeTruthy();
    expect(ui().queryByRole('slider', { name: new RegExp(M.blur) })).toBeNull();
    expect(previewMenu()?.getAttribute('data-glass')).toBe('tinted');
    expect(previewMenu()?.style.backgroundImage).toContain('linear-gradient');
  });

  it('moving the sliders changes the look-alike', async () => {
    await open();
    fireEvent.click(style(M.styles.frosted));
    fireEvent.change(ui().getByRole('slider', { name: new RegExp(M.blur) }), { target: { value: '30' } });
    expect(previewMenu()?.style.backdropFilter).toBe('blur(30px)');
  });

  it('Apply writes the glass menu rules into Spotify’s file; Normal writes none', async () => {
    const fake = await open();
    await applyNow(fake);
    expect(appliedCss(fake)).not.toContain('Glass menus');
    fireEvent.click(style(M.styles.frosted));
    await applyNow(fake);
    expect(appliedCss(fake)).toContain('/* 7b. Glass menus');
    expect(appliedCss(fake)).toContain('backdrop-filter: blur(14px)');
    fireEvent.click(style(M.styles.normal));
    await applyNow(fake);
    expect(appliedCss(fake)).not.toContain('Glass menus');
  });

  it('saved designs keep their menu look, and editing one brings it back', async () => {
    const fake = await open();
    fireEvent.click(style(M.styles.tinted));
    fireEvent.click(screen.getByRole('button', { name: D.nav }));
    fireEvent.change(screen.getByRole('textbox', { name: D.nameLabel }), { target: { value: 'Glassy' } });
    fireEvent.click(screen.getByRole('button', { name: D.save }));
    await screen.findByText(D.saved('Glassy'));
    const saved = fake.calls.findLast((c) => c.method === 'saveDesign');
    expect(saved?.method === 'saveDesign' && saved.json).toContain('"style": "tinted"');

    fireEvent.click(screen.getByRole('button', { name: M.nav }));
    fireEvent.click(style(M.styles.normal));
    fireEvent.click(screen.getByRole('button', { name: D.nav }));
    fireEvent.click(within(screen.getByRole('listitem', { name: 'Glassy' })).getByRole('button', { name: D.edit }));
    fireEvent.click(await screen.findByRole('button', { name: M.nav }));
    expect((style(M.styles.tinted) as HTMLInputElement).checked).toBe(true);
  });

  it('regression: loading a glass design and then choosing Normal really turns the glass off (nothing lingers in the loaded design)', async () => {
    const fake = await open();
    fireEvent.click(style(M.styles.frosted));
    fireEvent.click(screen.getByRole('button', { name: D.nav }));
    fireEvent.change(screen.getByRole('textbox', { name: D.nameLabel }), { target: { value: 'Old glass' } });
    fireEvent.click(screen.getByRole('button', { name: D.save }));
    await screen.findByText(D.saved('Old glass'));
    fireEvent.click(within(screen.getByRole('listitem', { name: 'Old glass' })).getByRole('button', { name: D.edit }));
    fireEvent.click(await screen.findByRole('button', { name: M.nav }));
    fireEvent.click(style(M.styles.normal));
    expect(previewMenu()?.getAttribute('data-glass')).toBeNull();
    await applyNow(fake);
    expect(appliedCss(fake)).not.toContain('Glass menus');
  });
});
