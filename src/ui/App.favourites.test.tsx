// @vitest-environment jsdom
// Favourites (I-009 U-03): star fonts and colours, "Favourites only" filters, remembered between runs.
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createFakeAdapters } from '../adapters/fake';
import { App } from './App';
import { FAV_TEXT as V, FONT_TEXT as F, TEXT } from './messages';

beforeEach(() => {
  window.localStorage.clear();
});
afterEach(cleanup);

async function open(start: 'colour' | 'parts' = 'parts') {
  const fake = createFakeAdapters();
  render(<App adapters={fake} start={start} />);
  await screen.findByText('Spicetify 2.46.7');
  if (start === 'parts') fireEvent.click(screen.getByRole('radio', { name: 'Song titles' }));
  return fake;
}
const star = (family: string) => screen.getByRole('button', { name: V.starFont(family) });
const unstar = (family: string) => screen.getByRole('button', { name: V.unstarFont(family) });
const only = () => screen.getByRole('checkbox', { name: V.only });

describe('favourite fonts', () => {
  it('every built-in font has a star; pressing it stars the font and the label changes', async () => {
    await open();
    expect(star('Fraunces').getAttribute('aria-pressed')).toBe('false');
    fireEvent.click(star('Fraunces'));
    expect(unstar('Fraunces').getAttribute('aria-pressed')).toBe('true');
  });

  it('the star is a real button, so the keyboard works and a screen reader hears what it does', async () => {
    await open();
    const b = star('Fraunces');
    expect(b.tagName).toBe('BUTTON');
    expect(b.getAttribute('type')).toBe('button');
  });

  it('"Favourites only" lists just the starred fonts; with none it says how to star one', async () => {
    await open();
    fireEvent.click(only());
    expect(screen.getByText(V.emptyFonts)).toBeTruthy();
    fireEvent.click(only());
    fireEvent.click(star('Fraunces'));
    fireEvent.click(star('Lora'));
    fireEvent.click(only());
    const list = screen.getByRole('list', { name: F.tabs.bundled });
    expect(within(list).getAllByRole('listitem')).toHaveLength(2);
    expect(within(list).getByRole('button', { name: 'Fraunces' })).toBeTruthy();
    expect(within(list).queryByRole('button', { name: 'Inter' })).toBeNull();
    fireEvent.click(only());
    expect(within(list).getAllByRole('listitem').length).toBeGreaterThan(2);
  });

  it('stars are remembered after the app is opened again', async () => {
    await open();
    fireEvent.click(star('Fraunces'));
    cleanup();
    await open();
    expect(unstar('Fraunces')).toBeTruthy();
  });

  it('works for fonts on this PC and for Google results too, and the same family is starred in both', async () => {
    await open();
    fireEvent.click(screen.getByRole('radio', { name: F.tabs.windows }));
    fireEvent.click(await screen.findByRole('button', { name: V.starFont('Georgia') }));
    fireEvent.click(only());
    const list = screen.getByRole('list', { name: F.tabs.windows });
    expect(within(list).getAllByRole('listitem')).toHaveLength(1);
    fireEvent.click(only());

    fireEvent.click(screen.getByRole('radio', { name: F.tabs.google }));
    fireEvent.change(screen.getByRole('searchbox', { name: F.searchLabel }), { target: { value: 'space' } });
    fireEvent.click(screen.getByRole('button', { name: F.search }));
    fireEvent.click(await screen.findByRole('button', { name: V.starFont('Space Grotesk') }));
    expect(unstar('Space Grotesk')).toBeTruthy();
    fireEvent.click(screen.getByRole('radio', { name: F.tabs.bundled }));
    expect(unstar('Space Grotesk')).toBeTruthy(); // the same family is a built-in font too
  });

  it('starring a font does not choose it for the part', async () => {
    await open();
    fireEvent.click(star('Fraunces'));
    expect(screen.getByText(F.spotifyOwn)).toBeTruthy();
  });
});

describe('favourite colours', () => {
  const colourStar = (hex: string) => screen.getByRole('button', { name: V.starColour(hex) });
  const swatch = (hex: string) => screen.getByRole('button', { name: V.chooseColour(hex) });
  const typeHex = (hex: string) => {
    fireEvent.change(document.querySelector('input[type=color]') as HTMLInputElement, { target: { value: hex } });
  };

  it('the colour in use can be starred', async () => {
    await open('colour');
    const current = (document.querySelector('input[type=color]') as HTMLInputElement).value;
    fireEvent.click(colourStar(current));
    expect(screen.getByRole('button', { name: V.unstarColour(current) }).getAttribute('aria-pressed')).toBe('true');
  });

  it('a starred colour can be used again later; "Favourites only" lists just the starred ones', async () => {
    await open('colour');
    typeHex('#ff0066');
    fireEvent.click(colourStar('#ff0066'));
    typeHex('#00aa88');
    fireEvent.click(only());
    expect(screen.queryByRole('button', { name: V.chooseColour('#00aa88') })).toBeNull();
    fireEvent.click(swatch('#ff0066'));
    expect((document.querySelector('input[type=color]') as HTMLInputElement).value).toBe('#ff0066');
  });

  it('with nothing starred, "Favourites only" says how to star a colour', async () => {
    await open('colour');
    fireEvent.click(only());
    expect(screen.getByText(V.emptyColours)).toBeTruthy();
  });

  it('a colour that was applied is offered again, and starred colours are remembered', async () => {
    await open('colour');
    typeHex('#3366cc');
    fireEvent.click(screen.getByRole('button', { name: TEXT.apply }));
    await screen.findByText(TEXT.applied);
    typeHex('#cc6633');
    expect(swatch('#3366cc')).toBeTruthy();
    fireEvent.click(colourStar('#cc6633'));
    cleanup();
    await open('colour');
    expect(swatch('#3366cc')).toBeTruthy();
    fireEvent.click(only());
    expect(swatch('#cc6633')).toBeTruthy();
  });
});
