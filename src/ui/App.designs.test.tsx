// @vitest-environment jsdom
// Home and My designs (I-009 U-01, U-02): open on Home, save under a name, apply / edit / rename / delete.
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createFakeAdapters, type FakeAdapters } from '../adapters/fake';
import { schemeFromSeed } from '../engine/scheme';
import { serialiseTheme } from '../engine/theme';
import { App, type View } from './App';
import { oneColourDesign } from './design';
import { savedDesign } from './myDesigns';
import { COMPARE_TEXT, DESIGNS_TEXT as D, HOME_TEXT as H, STUDIO_TEXT, TEXT } from './messages';
import { openScreen } from './navigate.testkit';

beforeEach(() => {
  window.localStorage.clear();
});
afterEach(cleanup);

async function open(fake: FakeAdapters = createFakeAdapters(), start: View = 'home') {
  render(<App adapters={fake} start={start} />);
  await screen.findByText('Spicetify 2.46.7');
  return fake;
}
const nameBox = () => screen.getByRole('textbox', { name: D.nameLabel });
async function saveAs(name: string) {
  fireEvent.change(nameBox(), { target: { value: name } });
  fireEvent.click(screen.getByRole('button', { name: D.save }));
  await screen.findByText(D.saved(name));
}

describe('Last applied (at the top of My designs)', () => {
  it('offers the design that was applied last (and re-applies it)', async () => {
    const fake = await open(undefined, 'colour');
    fireEvent.click(screen.getByRole('button', { name: TEXT.apply }));
    await screen.findByText(TEXT.applied);
    openScreen(D.nav);
    expect(screen.getByText(/One colour #1db954/)).toBeTruthy();
    const before = fake.calls.filter((c) => c.method === 'applyTheme').length;
    fireEvent.click(screen.getByRole('button', { name: H.applyAgain }));
    await waitFor(() => {
      expect(fake.calls.filter((c) => c.method === 'applyTheme').length).toBe(before + 1);
    });
  });

  it('with nothing applied it says so, and "Apply again" is not offered', async () => {
    await open(undefined, 'designs');
    expect(screen.getByText(H.lastNone)).toBeTruthy();
    expect(screen.queryByRole('button', { name: H.applyAgain })).toBeNull();
  });

  it('remembers the last applied design across a restart', async () => {
    const fake = await open(undefined, 'colour');
    fireEvent.click(screen.getByRole('button', { name: TEXT.apply }));
    await screen.findByText(TEXT.applied);
    cleanup();
    await open(fake, 'designs');
    expect(screen.getByText(/One colour #1db954/)).toBeTruthy();
  });
});

describe('My designs', () => {
  it('starts empty and says how to fill it', async () => {
    await open(undefined, 'designs');
    expect(screen.getByText(D.empty)).toBeTruthy();
  });

  it('saves the design in progress under a name, and it is still there after a restart', async () => {
    const fake = await open(undefined, 'colour');
    fireEvent.change(document.querySelector('input[type=color]') as HTMLInputElement, { target: { value: '#8b5cf6' } });
    openScreen(D.nav);
    await saveAs('Midnight mix');
    expect(screen.getByRole('listitem', { name: 'Midnight mix' })).toBeTruthy();
    cleanup();
    await open(fake, 'designs');
    expect(await screen.findByRole('listitem', { name: 'Midnight mix' })).toBeTruthy();
  });

  it('says in plain words what is wrong with a name: empty, too long, already used', async () => {
    await open(undefined, 'designs');
    fireEvent.click(screen.getByRole('button', { name: D.save }));
    expect(await screen.findByText(D.nameProblems.empty)).toBeTruthy();
    fireEvent.change(nameBox(), { target: { value: 'x'.repeat(41) } });
    fireEvent.click(screen.getByRole('button', { name: D.save }));
    expect(await screen.findByText(D.nameProblems['too-long'])).toBeTruthy();
    fireEvent.change(nameBox(), { target: { value: 'Mine' } });
    fireEvent.click(screen.getByRole('button', { name: D.save }));
    await screen.findByText(D.saved('Mine'));
    fireEvent.change(nameBox(), { target: { value: 'mine' } });
    fireEvent.click(screen.getByRole('button', { name: D.save }));
    expect(await screen.findByText(D.nameProblems.taken)).toBeTruthy();
  });

  it('says so when the design could not be saved, and keeps what was typed', async () => {
    const fake = createFakeAdapters();
    fake.fail('saveDesign', { kind: 'file-io', detail: 'disk full' });
    await open(fake, 'designs');
    fireEvent.change(nameBox(), { target: { value: 'Mine' } });
    fireEvent.click(screen.getByRole('button', { name: D.save }));
    expect(await screen.findByText(D.saveFailed)).toBeTruthy();
    expect((nameBox() as HTMLInputElement).value).toBe('Mine');
  });

  it('Apply on a saved design that is not the one showing applies it (not what is in the editor)', async () => {
    const fake = await open(undefined, 'colour');
    fireEvent.change(document.querySelector('input[type=color]') as HTMLInputElement, { target: { value: '#8b5cf6' } });
    openScreen(D.nav);
    await saveAs('Violet');
    fireEvent.change(document.querySelector('input[type=color]') as HTMLInputElement, { target: { value: '#ff0000' } });
    await saveAs('Red'); // now "Red" is the one showing
    const card = screen.getByRole('listitem', { name: 'Violet' });
    fireEvent.click(within(card).getByRole('button', { name: D.apply }));
    await screen.findByText(TEXT.applied);
    const call = fake.calls.filter((c) => c.method === 'applyTheme').at(-1);
    expect(call && 'id' in call && call.id).toMatch(/^violet-[0-9a-f]{4}$/);
    expect(call && 'files' in call && call.files.colorIni).toContain(
      schemeFromSeed('#8b5cf6', 'dark').colours.button.slice(1),
    );
  });

  it('Edit brings a saved design back into the editor with its colour', async () => {
    await open(undefined, 'colour');
    fireEvent.change(document.querySelector('input[type=color]') as HTMLInputElement, { target: { value: '#8b5cf6' } });
    openScreen(D.nav);
    await saveAs('Violet');
    fireEvent.change(document.querySelector('input[type=color]') as HTMLInputElement, { target: { value: '#ff0000' } });
    fireEvent.click(within(screen.getByRole('listitem', { name: 'Violet' })).getByRole('button', { name: D.edit }));
    expect((document.querySelector('input[type=color]') as HTMLInputElement).value).toBe('#8b5cf6');
  });

  it('rename works, refuses a name that is used by another design, and keeps the old name when cancelled', async () => {
    await open(undefined, 'designs');
    await saveAs('First');
    await saveAs('Second');
    const first = () => screen.getByRole('listitem', { name: 'First' });
    fireEvent.click(within(first()).getByRole('button', { name: D.rename }));
    fireEvent.change(within(first()).getByRole('textbox'), { target: { value: 'second' } });
    fireEvent.click(within(first()).getByRole('button', { name: D.renameSave }));
    expect(await screen.findByText(D.nameProblems.taken)).toBeTruthy();
    fireEvent.click(within(first()).getByRole('button', { name: D.cancel }));
    expect(first()).toBeTruthy();
    fireEvent.click(within(first()).getByRole('button', { name: D.rename }));
    fireEvent.change(within(first()).getByRole('textbox'), { target: { value: 'Third' } });
    fireEvent.click(within(first()).getByRole('button', { name: D.renameSave }));
    expect(await screen.findByRole('listitem', { name: 'Third' })).toBeTruthy();
    expect(screen.queryByRole('listitem', { name: 'First' })).toBeNull();
  });

  it('delete asks first; keeping it changes nothing, confirming removes it for good', async () => {
    const fake = await open(undefined, 'designs');
    await saveAs('Doomed');
    const card = () => screen.getByRole('listitem', { name: 'Doomed' });
    fireEvent.click(within(card()).getByRole('button', { name: D.delete }));
    expect(within(card()).getByText(D.deleteAsk('Doomed'))).toBeTruthy();
    fireEvent.click(within(card()).getByRole('button', { name: D.deleteNo }));
    expect(card()).toBeTruthy();
    fireEvent.click(within(card()).getByRole('button', { name: D.delete }));
    fireEvent.click(within(card()).getByRole('button', { name: D.deleteYes }));
    await waitFor(() => {
      expect(screen.queryByRole('listitem', { name: 'Doomed' })).toBeNull();
    });
    expect((await fake.listDesigns()).ok && (await fake.listDesigns())).toMatchObject({ value: [] });
  });

  it('regression: a damaged file is shown as damaged with only Delete, and never crashes the list', async () => {
    const fake = createFakeAdapters();
    await fake.saveDesign('broken-0000', '{not json');
    await open(fake, 'designs');
    expect(await screen.findByText(D.damaged)).toBeTruthy();
    const card = document.querySelector<HTMLElement>('.design-card') as HTMLElement;
    expect(within(card).queryByRole('button', { name: D.apply })).toBeNull();
    expect(within(card).getByRole('button', { name: D.delete })).toBeTruthy();
  });

  it('Apply on a card is off while Spicetify is not ready', async () => {
    const fake = createFakeAdapters({ spotify: 'missing', spotifyVersion: null, spicetifyVersion: null });
    const theme = savedDesign(
      oneColourDesign({ seed: '#8b5cf6', mode: 'dark' }, '2026-12-11T10:00:00.000Z'),
      'Mine',
      'mine-1a2b',
      '2026-12-11T10:00:00.000Z',
    );
    await fake.saveDesign(theme.id, serialiseTheme(theme));
    render(<App adapters={fake} start="designs" />);
    const card = await screen.findByRole('listitem', { name: 'Mine' });
    expect(within(card).getByRole('button', { name: D.apply })).toHaveProperty('disabled', true);
  });
});

describe('picking a saved design (owner, 2026-12-12: see it in the preview, then change it)', () => {
  const accent = () =>
    document.querySelector<HTMLElement>('[data-testid="preview"]')?.style.getPropertyValue('--spice-button');
  const card = (name: string) => within(screen.getByRole('listitem', { name }));
  const show = (name: string) => card(name).getByRole('button', { name: D.show(name) });
  const colour = (hex: string) =>
    fireEvent.change(document.querySelector('input[type=color]') as HTMLInputElement, { target: { value: hex } });
  const stored = (fake: FakeAdapters) => {
    const call = fake.calls.findLast((c) => c.method === 'saveDesign');
    return call?.method === 'saveDesign'
      ? { id: call.id, json: JSON.parse(call.json) as Record<string, unknown> }
      : null;
  };

  /** Saves "Purple", then moves the editor to orange. */
  async function purpleSaved() {
    const fake = await open(undefined, 'colour');
    colour('#8b5cf6');
    const purple = accent();
    openScreen(D.nav);
    await saveAs('Purple');
    openScreen('One colour');
    colour('#f97316');
    openScreen(D.nav);
    expect(accent()).not.toBe(purple);
    return { fake, purple: purple as string };
  }

  it('regression: clicking a saved design shows it in the preview, and My designs stays open', async () => {
    const { purple } = await purpleSaved();
    fireEvent.click(show('Purple'));
    await waitFor(() => {
      expect(accent()).toBe(purple);
    });
    expect(card('Purple').getByText(D.showing)).toBeTruthy();
    expect(screen.getByRole('textbox', { name: D.nameLabel })).toBeTruthy();
  });

  it('regression: Apply on a saved design also shows it in the preview', async () => {
    const { purple } = await purpleSaved();
    await saveAs('Orange'); // Purple is not the one showing
    fireEvent.click(card('Purple').getByRole('button', { name: D.apply }));
    await screen.findByText(TEXT.applied);
    expect(accent()).toBe(purple);
  });

  it('a change after picking it shows in the preview, and "Save changes" writes it into that design', async () => {
    const { fake } = await purpleSaved();
    const first = stored(fake);
    fireEvent.click(show('Purple'));
    await waitFor(() => {
      expect(card('Purple').getByText(D.showing)).toBeTruthy();
    });
    openScreen('One colour');
    colour('#22c55e');
    const green = accent();
    openScreen(D.nav);
    fireEvent.click(card('Purple').getByRole('button', { name: D.saveChanges }));
    await screen.findByText(D.savedChanges('Purple'));
    const after = stored(fake);
    expect(after?.id).toBe(first?.id);
    expect(after?.json.name).toBe('Purple');
    expect(after?.json.createdAt).toBe(first?.json.createdAt);
    expect((after?.json.colours as Record<string, string>).button).toBe(green);
  });

  it('Apply on the design you are changing applies what the preview shows', async () => {
    const { fake } = await purpleSaved();
    fireEvent.click(show('Purple'));
    await waitFor(() => {
      expect(card('Purple').getByText(D.showing)).toBeTruthy();
    });
    openScreen('One colour');
    colour('#22c55e');
    const green = accent() as string;
    openScreen(D.nav);
    fireEvent.click(card('Purple').getByRole('button', { name: D.apply }));
    await screen.findByText(TEXT.applied);
    expect(accent()).toBe(green);
    const call = fake.calls.findLast((c) => c.method === 'applyTheme');
    expect(call?.method === 'applyTheme' && call.files.colorIni.toLowerCase()).toContain(green.slice(1).toLowerCase());
    // …and under its own name, so "Last applied" and "Apply again" mean this design.
    expect(call?.method === 'applyTheme' && call.id).toBe(stored(fake)?.id);
  });

  it('the design you have just saved is the one marked as showing', async () => {
    await purpleSaved();
    await saveAs('Orange');
    expect(card('Orange').getByText(D.showing)).toBeTruthy();
    expect(card('Purple').queryByText(D.showing)).toBeNull();
  });
});

describe('small pictures of saved designs (owner, 2026-12-13)', () => {
  const mini = (el: HTMLElement) => el.querySelector<HTMLElement>('[data-testid="design-mini"]');
  const accent = (el: HTMLElement | null | undefined) => el?.style.getPropertyValue('--spice-button');
  const big = () => screen.getByTestId('preview');
  const peeked = () => screen.queryByTestId('preview-peek');
  const card = (name: string) => screen.getByRole('listitem', { name });
  const picture = (name: string) => within(card(name)).getByRole('button', { name: D.show(name) });
  const setColour = (value: string) => {
    fireEvent.change(document.querySelector('input[type=color]') as HTMLInputElement, { target: { value } });
  };
  /** A violet design saved, then the editor moved on to red. */
  async function violetSavedRedShowing() {
    const fake = await open(undefined, 'colour');
    setColour('#8b5cf6');
    const violet = accent(big());
    openScreen(D.nav);
    await saveAs('Violet');
    setColour('#ff0000');
    const red = accent(big());
    expect(red).not.toBe(violet);
    return { fake, violet, red };
  }

  it('regression: each saved design shows a small picture of Spotify in its own look, not just four stripes', async () => {
    const { violet } = await violetSavedRedShowing();
    expect(accent(mini(card('Violet')))).toBe(violet);
  });

  it('resting the cursor on it shows it in the big preview; moving away goes back, with nothing changed', async () => {
    const { violet, red } = await violetSavedRedShowing();
    expect(peeked()).toBeNull();
    fireEvent.mouseEnter(picture('Violet'));
    expect(accent(peeked())).toBe(violet);
    expect(screen.getByText(D.peeking('Violet'))).toBeTruthy();
    fireEvent.mouseLeave(picture('Violet'));
    expect(peeked()).toBeNull();
    expect(accent(big())).toBe(red);
    expect(screen.queryByText(D.peeking('Violet'))).toBeNull();
  });

  it('the keyboard does the same: focus shows it, moving on takes it away', async () => {
    const { violet } = await violetSavedRedShowing();
    fireEvent.focus(picture('Violet'));
    expect(accent(peeked())).toBe(violet);
    fireEvent.blur(picture('Violet'));
    expect(peeked()).toBeNull();
  });

  it('clicking it still picks the design, and the big preview is then that design itself', async () => {
    const { violet } = await violetSavedRedShowing();
    fireEvent.mouseEnter(picture('Violet'));
    fireEvent.click(picture('Violet'));
    await waitFor(() => {
      expect(accent(big())).toBe(violet);
    });
    expect(peeked()).toBeNull();
  });

  it('looking while comparing leaves the compare view as it was', async () => {
    const { violet } = await violetSavedRedShowing();
    fireEvent.click(screen.getByRole('button', { name: STUDIO_TEXT.compare }));
    fireEvent.click(screen.getByRole('radio', { name: COMPARE_TEXT.layouts.slider }));
    fireEvent.mouseEnter(picture('Violet'));
    expect(accent(peeked())).toBe(violet);
    fireEvent.mouseLeave(picture('Violet'));
    expect(screen.getByRole<HTMLInputElement>('radio', { name: COMPARE_TEXT.layouts.slider }).checked).toBe(true);
  });

  it('the last applied design has the same small picture, and it shows in the big preview too', async () => {
    await open(undefined, 'colour');
    setColour('#8b5cf6');
    const violet = accent(big());
    fireEvent.click(screen.getByRole('button', { name: TEXT.apply }));
    await screen.findByText(TEXT.applied);
    setColour('#ff0000');
    openScreen(D.nav);
    const look = screen.getByRole('button', { name: H.look });
    expect(accent(mini(look))).toBe(violet);
    fireEvent.mouseEnter(look);
    expect(accent(peeked())).toBe(violet);
    fireEvent.mouseLeave(look);
    expect(peeked()).toBeNull();
  });

  it('a photo design’s small picture shows its photo', async () => {
    const fake = createFakeAdapters();
    const base = oneColourDesign({ seed: '#8b5cf6', mode: 'dark' }, new Date(0).toISOString());
    const wallpaper = { enabled: true, image: 'images/beach.jpg', blur: 16, dim: 0.55, filter: 'original', grain: 0 };
    const theme = savedDesign({ ...base, wallpaper } as typeof base, 'Beach', 'beach-0001', new Date(0).toISOString());
    await fake.saveDesign(theme.id, serialiseTheme(theme));
    await open(fake, 'designs');
    await waitFor(() => {
      const wall = card('Beach').querySelector<HTMLElement>('[data-testid="preview-wallpaper"]');
      expect(wall?.style.backgroundImage).toContain('data:image');
    });
  });
});
