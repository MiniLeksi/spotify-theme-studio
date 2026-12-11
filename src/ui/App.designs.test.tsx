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
import { DESIGNS_TEXT as D, HOME_TEXT as H, TEXT } from './messages';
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
const go = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const doors = () => within(screen.getByRole('navigation', { name: H.doorsLabel }));
const nameBox = () => screen.getByRole('textbox', { name: D.nameLabel });
async function saveAs(name: string) {
  fireEvent.change(nameBox(), { target: { value: name } });
  fireEvent.click(screen.getByRole('button', { name: D.save }));
  await screen.findByText(D.saved(name));
}

describe('Home', () => {
  it('is the first screen when the app starts there, with a door to every screen', async () => {
    await open();
    expect(screen.getByRole('heading', { name: H.title })).toBeTruthy();
    for (const door of [H.doors.colour, H.doors.parts, H.doors.designs, H.doors.icons, H.doors.menus])
      expect(doors().getByRole('button', { name: new RegExp(door.title) })).toBeTruthy();
    expect(screen.queryByRole('heading', { name: TEXT.colourPanel })).toBeNull();
  });

  it('the doors open their screens, and the Home button comes back', async () => {
    await open();
    fireEvent.click(doors().getByRole('button', { name: new RegExp(H.doors.colour.title) }));
    expect(screen.getByRole('heading', { name: TEXT.colourPanel })).toBeTruthy();
    go(H.nav);
    fireEvent.click(doors().getByRole('button', { name: new RegExp(H.doors.designs.title) }));
    expect(screen.getByRole('heading', { name: D.title })).toBeTruthy();
  });

  it('says nothing was applied yet, then offers the design that was applied last (and re-applies it)', async () => {
    const fake = await open(undefined, 'colour');
    fireEvent.click(screen.getByRole('button', { name: TEXT.apply }));
    await screen.findByText(TEXT.applied);
    go(H.nav);
    expect(screen.getByText(/One colour #1db954/)).toBeTruthy();
    const before = fake.calls.filter((c) => c.method === 'applyTheme').length;
    fireEvent.click(screen.getByRole('button', { name: H.applyAgain }));
    await waitFor(() => {
      expect(fake.calls.filter((c) => c.method === 'applyTheme').length).toBe(before + 1);
    });
  });

  it('with nothing applied it says so, and "Apply again" is not offered', async () => {
    await open();
    expect(screen.getByText(H.lastNone)).toBeTruthy();
    expect(screen.queryByRole('button', { name: H.applyAgain })).toBeNull();
  });

  it('remembers the last applied design across a restart', async () => {
    const fake = await open(undefined, 'colour');
    fireEvent.click(screen.getByRole('button', { name: TEXT.apply }));
    await screen.findByText(TEXT.applied);
    cleanup();
    await open(fake);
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

  it('Apply on a saved design applies that design (not the one in the editor)', async () => {
    const fake = await open(undefined, 'colour');
    fireEvent.change(document.querySelector('input[type=color]') as HTMLInputElement, { target: { value: '#8b5cf6' } });
    openScreen(D.nav);
    await saveAs('Violet');
    fireEvent.change(document.querySelector('input[type=color]') as HTMLInputElement, { target: { value: '#ff0000' } });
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
