// @vitest-environment jsdom
// The Gradient menu (ADR-0024): switch a background gradient on, pick its colours, direction and strength, see it in the
// look-alike, apply it, and get the design back unchanged when it is off.
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createFakeAdapters, type FakeAdapters } from '../adapters/fake';
import { App } from './App';
import { GRADIENT_TEXT as G, TEMPLATES_TEXT as T, TEXT } from './messages';
import { openScreen } from './navigate.testkit';

beforeEach(() => {
  window.localStorage.clear();
});
afterEach(cleanup);

async function open(fake: FakeAdapters = createFakeAdapters()) {
  render(<App adapters={fake} start="gradient" />);
  await screen.findByText('Spicetify 2.46.7');
  return fake;
}
const ui = () => within(screen.getByRole('region', { name: G.title }));
const on = () => fireEvent.click(ui().getByRole('radio', { name: G.on }));
const colourInputs = () => ui().queryAllByLabelText(/^Colour \d$/);
const wall = () => document.querySelector<HTMLElement>('[data-testid="preview"] [data-testid="preview-wallpaper"]');
async function appliedCss(fake: FakeAdapters) {
  const before = fake.calls.filter((c) => c.method === 'applyTheme').length;
  fireEvent.click(screen.getByRole('button', { name: TEXT.apply }));
  await waitFor(() => {
    expect(fake.calls.filter((c) => c.method === 'applyTheme').length).toBe(before + 1);
  });
  const call = fake.calls.findLast((c) => c.method === 'applyTheme');
  return call?.method === 'applyTheme' ? call.files.userCss : '';
}

describe('Gradient menu', () => {
  it('starts off: no colour pickers, no gradient in the look-alike or in Spotify’s file', async () => {
    const fake = await open();
    expect(colourInputs()).toHaveLength(0);
    expect(wall()).toBeNull();
    expect(await appliedCss(fake)).not.toContain('Background gradient');
  });

  it('switching it on shows three colours in the look-alike and in Spotify’s file', async () => {
    const fake = await open();
    on();
    expect(colourInputs()).toHaveLength(3);
    expect(wall()?.style.backgroundImage).toContain('linear-gradient(160deg');
    expect(await appliedCss(fake)).toContain('Background gradient');
  });

  it('colours can be changed, added up to four and removed down to two', async () => {
    const fake = await open();
    on();
    fireEvent.change(colourInputs()[0] as HTMLElement, { target: { value: '#ff0000' } });
    fireEvent.click(ui().getByRole('button', { name: G.add }));
    expect(colourInputs()).toHaveLength(4);
    expect(ui().queryByRole('button', { name: G.add })).toBeNull();
    expect(await appliedCss(fake)).toContain('#ff0000');
    for (let i = 0; i < 2; i++) fireEvent.click(ui().getByRole('button', { name: G.remove }));
    expect(colourInputs()).toHaveLength(2);
    expect(ui().queryByRole('button', { name: G.remove })).toBeNull();
  });

  it('direction and darken move the gradient; Off takes it away again', async () => {
    const fake = await open();
    const plain = await appliedCss(fake);
    on();
    fireEvent.change(ui().getByRole('slider', { name: new RegExp(G.angle) }), { target: { value: '90' } });
    fireEvent.change(ui().getByRole('slider', { name: new RegExp(G.dim) }), { target: { value: '60' } });
    const css = await appliedCss(fake);
    expect(css).toContain('linear-gradient(90deg');
    expect(css).toContain('--spice-rgb-sidebar), 0.6)');
    fireEvent.click(ui().getByRole('radio', { name: G.off }));
    expect(await appliedCss(fake)).toBe(plain);
  });

  const useCard = (name: string) => {
    openScreen('Templates');
    const card = screen.getByRole('listitem', { name: T.forName(name) });
    fireEvent.click(within(card).getByRole('button', { name: T.useWhole }));
  };
  const typeColour = () => {
    openScreen(/^One colour/);
    fireEvent.change(screen.getByRole('textbox', { name: TEXT.hexLabel }), { target: { value: '22AA44' } });
  };

  it('regression: picking a new colour takes a template’s gradient away with the rest of its colours', async () => {
    const fake = await open();
    useCard('Tokyo Night');
    typeColour();
    expect(wall()).toBeNull();
    expect(await appliedCss(fake)).not.toContain('Background gradient');
  });

  it('a gradient you made or changed stays when you pick a new colour', async () => {
    const fake = await open();
    on();
    typeColour();
    expect(wall()?.style.backgroundImage).toContain('linear-gradient');
    useCard('Tokyo Night');
    openScreen('Gradient');
    fireEvent.change(colourInputs()[0] as HTMLElement, { target: { value: '#ff0000' } });
    typeColour();
    expect(await appliedCss(fake)).toContain('#ff0000');
  });

  it('a template brings its own gradient or none, and the menu shows it', async () => {
    await open();
    on();
    openScreen('Templates');
    const card = screen.getByRole('listitem', { name: T.forName('Midnight') });
    fireEvent.click(within(card).getByRole('button', { name: T.useWhole }));
    openScreen('Gradient');
    expect(colourInputs()).toHaveLength(0);
  });
});
