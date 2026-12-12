// @vitest-environment jsdom
// Templates and mixing (I-003 U-02, U-04): the gallery, whole or layered use, copying one part, switching a part off.
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createFakeAdapters } from '../adapters/fake';
import { PARTS } from '../engine/parts';
import { TEMPLATES } from '../engine/templates';
import { App } from './App';
import { openScreen } from './navigate.testkit';
import { INSPECTOR_TEXT as I, MIX_TEXT as M, TEMPLATES_TEXT as T, TEXT } from './messages';

beforeEach(() => {
  window.localStorage.clear();
});
afterEach(cleanup);

async function open() {
  const fake = createFakeAdapters();
  render(<App adapters={fake} start="templates" />);
  await screen.findByText('Spicetify 2.46.7');
  return fake;
}
const card = (name: string) => screen.getByRole('listitem', { name: T.forName(name) });
const use = (name: string, button: string) => {
  fireEvent.click(within(card(name)).getByRole('button', { name: button }));
};

describe('Templates gallery', () => {
  it('shows a card for each of the fourteen templates, with a way to take it whole or in layers', async () => {
    await open();
    expect(screen.getAllByRole('listitem')).toHaveLength(14);
    for (const t of TEMPLATES) {
      const c = card(t.name);
      for (const label of [T.useWhole, T.colours, T.fontsAndShapes])
        expect(within(c).getByRole('button', { name: label })).toBeTruthy();
    }
  });

  it('the icons layer is off while a template has no icons of its own', async () => {
    await open();
    expect(within(card('Midnight')).getByRole('button', { name: T.icons })).toHaveProperty('disabled', true);
  });

  it('"Use this template" brings its colours and fonts into the editor, says so, and Apply writes that template', async () => {
    const fake = await open();
    use('Sakura', T.useWhole);
    openScreen('One colour'); // the note lives in the colour menu; its header also names the template
    expect(screen.getByText(T.basedOn('Sakura'))).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: TEXT.apply }));
    await screen.findByText(TEXT.applied);
    const call = fake.calls.filter((c) => c.method === 'applyTheme').at(-1);
    expect(call && 'id' in call && call.id).toBe('sakura-0a04');
    expect(call && 'files' in call && call.files.userCss).toContain('Playfair Display');
  });

  it('"Just its colours" keeps my fonts and parts; "Just its fonts and shapes" keeps my colours', async () => {
    const fake = await open();
    use('Sakura', T.useWhole); // fonts: Playfair
    openScreen(T.nav);
    use('Midnight', T.colours);
    fireEvent.click(screen.getByRole('button', { name: TEXT.apply }));
    await screen.findByText(TEXT.applied);
    let call = fake.calls.filter((c) => c.method === 'applyTheme').at(-1);
    expect(call && 'files' in call && call.files.userCss).toContain('Playfair Display');
    expect(call && 'files' in call && call.files.colorIni).toContain('[sakura-0a04]');

    openScreen(T.nav);
    use('Ember', T.fontsAndShapes);
    fireEvent.click(screen.getByRole('button', { name: TEXT.apply }));
    await waitFor(() => {
      call = fake.calls.filter((c) => c.method === 'applyTheme').at(-1);
      expect(call && 'files' in call && call.files.userCss).toContain('Bebas Neue');
    });
    expect(call && 'files' in call && call.files.userCss).not.toContain('Playfair Display');
  });

  it("picking a colour afterwards starts from the owner's own colour again", async () => {
    await open();
    use('Sakura', T.useWhole);
    openScreen('One colour');
    fireEvent.change(document.querySelector('input[type=color]') as HTMLInputElement, { target: { value: '#123456' } });
    expect(screen.queryByText(T.basedOn('Sakura'))).toBeNull();
  });

  it('a template can be saved as my own design and opened again for editing', async () => {
    await open();
    use('Moss', T.useWhole);
    openScreen('My designs');
    fireEvent.change(screen.getByRole('textbox', { name: 'Name' }), { target: { value: 'My moss' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save design' }));
    await screen.findByText('Saved as "My moss".');
    const mine = screen.getByRole('listitem', { name: 'My moss' });
    expect(within(mine).getByRole('button', { name: 'Edit' })).toHaveProperty('disabled', false);
    fireEvent.click(within(mine).getByRole('button', { name: 'Edit' }));
    expect(screen.getByText(T.basedOn('My moss'))).toBeTruthy(); // Edit opens the colour menu for you
  });
});

describe('mixing one part', () => {
  async function inEditor() {
    const fake = await open();
    openScreen(I.partEditor);
    fireEvent.click(screen.getByRole('radio', { name: PARTS['big-headings'] }));
    return fake;
  }

  it('shows the template\'s version next to mine before anything is copied, and changes nothing until "Copy it"', async () => {
    const fake = await inEditor();
    fireEvent.change(screen.getByRole('combobox', { name: M.copyLabel }), { target: { value: 'sakura-0a04' } });
    expect(screen.getByText(M.theirs('Sakura'))).toBeTruthy();
    expect(screen.getByText(M.yours)).toBeTruthy();
    expect(screen.getByText(M.withChange)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: M.cancel }));
    fireEvent.click(screen.getByRole('button', { name: TEXT.apply }));
    await screen.findByText(TEXT.applied);
    const call = fake.calls.filter((c) => c.method === 'applyTheme').at(-1);
    expect(call && 'files' in call && call.files.userCss).not.toContain('Playfair Display');
  });

  it('"Copy it" puts the template\'s part style into my design, font included', async () => {
    const fake = await inEditor();
    fireEvent.change(screen.getByRole('combobox', { name: M.copyLabel }), { target: { value: 'sakura-0a04' } });
    fireEvent.click(screen.getByRole('button', { name: M.copy }));
    fireEvent.click(screen.getByRole('button', { name: TEXT.apply }));
    await screen.findByText(TEXT.applied);
    const call = fake.calls.filter((c) => c.method === 'applyTheme').at(-1);
    expect(call && 'files' in call && call.files.userCss).toContain('Playfair Display');
  });

  it('"Use Spotify\'s own style" switches a styled part off', async () => {
    const fake = createFakeAdapters();
    render(<App adapters={fake} start="templates" />);
    await screen.findByText('Spicetify 2.46.7');
    use('Moss', T.useWhole); // Moss styles song titles with Lora
    fireEvent.click(screen.getByRole('button', { name: TEXT.apply }));
    await screen.findByText(TEXT.applied);
    const css = () => {
      const call = fake.calls.filter((c) => c.method === 'applyTheme').at(-1);
      return call && 'files' in call ? call.files.userCss : '';
    };
    expect(css()).toContain('main-trackList-rowMainContentTitle');

    openScreen(I.partEditor);
    fireEvent.click(screen.getByRole('radio', { name: PARTS['song-titles'] }));
    fireEvent.click(screen.getByRole('button', { name: M.switchOff }));
    fireEvent.click(screen.getByRole('button', { name: TEXT.apply }));
    await waitFor(() => {
      expect(css()).not.toContain('main-trackList-rowMainContentTitle');
    });
  });
});
