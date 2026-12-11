// @vitest-environment jsdom
// The part editor (I-006 U-03): click a part → inspector → preview → Apply writes the part's CSS.
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { createFakeAdapters } from '../adapters/fake';
import { PART_CATALOGUE, PART_IDS, PARTS } from '../engine/parts';
import { App } from './App';
import { openScreen } from './navigate.testkit';
import { INSPECTOR_TEXT as T, TEXT } from './messages';

afterEach(cleanup);

async function openEditor() {
  const fake = createFakeAdapters();
  render(<App adapters={fake} />);
  await screen.findByText('Spicetify 2.46.7');
  openScreen(T.partEditor);
  return fake;
}

const part = (id: string) => document.querySelector<HTMLElement>(`[data-testid="preview"] [data-part="${id}"]`);
const controls = () => screen.getByRole('group', { name: new RegExp(T.controlsFor) });

describe('part editor', () => {
  it('marks every part in the preview, so each one can be clicked', async () => {
    await openEditor();
    for (const id of PART_IDS) expect(part(id) ?? screen.getByTestId('preview'), id).toBeTruthy();
    for (const id of PART_IDS)
      expect(
        document.querySelector(
          `[data-testid="preview"][data-part="${id}"], [data-testid="preview"] [data-part="${id}"]`,
        ),
        id,
      ).not.toBeNull();
  });

  it('selects the part that is clicked in the preview and outlines it', async () => {
    await openEditor();
    fireEvent.click(part('card-titles') as HTMLElement);
    expect(part('card-titles')?.getAttribute('data-selected')).toBe('true');
    expect(screen.getByRole('radio', { name: PARTS['card-titles'] })).toHaveProperty('checked', true);
    expect(within(controls()).getByRole('heading').textContent).toBe(PARTS['card-titles']);
  });

  it('selects from the part list too (the keyboard way)', async () => {
    await openEditor();
    fireEvent.click(screen.getByRole('radio', { name: PARTS['search-box'] }));
    expect(part('search-box')?.getAttribute('data-selected')).toBe('true');
  });

  it('shows only the controls the selected part allows, for every part', async () => {
    await openEditor();
    const labelFor: Record<string, string> = {
      size: T.size,
      weight: T.weight,
      colour: T.colour,
      radius: T.radius,
      spacing: T.spacing,
      border: T.border,
      shadow: T.shadow,
      glow: T.glow,
    };
    for (const id of PART_IDS) {
      fireEvent.click(screen.getByRole('radio', { name: PARTS[id] }));
      const shown = Object.keys(labelFor).filter(
        (p) => within(controls()).queryAllByText(labelFor[p] ?? '', { selector: '.field-label' }).length > 0,
      );
      const expected = PART_CATALOGUE[id].allows.filter((p) => p !== 'font');
      expect(shown.sort(), id).toEqual([...expected].sort());
    }
  });

  it('draws a size change in the preview at once, and resets it', async () => {
    await openEditor();
    fireEvent.click(part('song-titles') as HTMLElement);
    fireEvent.change(within(controls()).getByRole('slider', { name: /^Size/ }), { target: { value: '30' } });
    expect(part('song-titles')?.style.fontSize).toBe('24px');
    fireEvent.click(screen.getByRole('button', { name: T.resetPart }));
    expect(part('song-titles')?.style.fontSize).toBe('');
  });

  it('makes an unreadable colour readable and tells the owner', async () => {
    await openEditor();
    fireEvent.click(part('song-titles') as HTMLElement);
    fireEvent.input(within(controls()).getByLabelText(T.colour), { target: { value: '#101010' } });
    expect(within(controls()).getByRole('status').textContent).toMatch(/Song titles colour made lighter/);
    expect(part('song-titles')?.style.color).not.toBe('rgb(16, 16, 16)');
  });

  it('applies the part styles: user.css carries the change', async () => {
    const fake = await openEditor();
    fireEvent.click(part('song-titles') as HTMLElement);
    fireEvent.change(within(controls()).getByRole('slider', { name: /^Size/ }), { target: { value: '22' } });
    fireEvent.click(screen.getByRole('button', { name: TEXT.apply }));
    await screen.findByText(TEXT.applied);
    const call = fake.calls.find((c) => c.method === 'applyTheme');
    expect(call?.method === 'applyTheme' && call.files.userCss).toMatch(
      /\.main-trackList-rowMainContentTitle[^}]*font-size: 22px !important/,
    );
  });

  it('leaves the preview a plain picture outside the part editor', async () => {
    render(<App adapters={createFakeAdapters()} />);
    await screen.findByText('Spicetify 2.46.7');
    expect(screen.getByTestId('preview').className).not.toMatch(/pickable/);
  });
});

describe('force checkbox (ADR-0019)', () => {
  it('is offered for every part, off by default, and Reset clears it', async () => {
    await openEditor();
    for (const id of PART_IDS) {
      fireEvent.click(screen.getByRole('radio', { name: PARTS[id] }));
      expect(screen.getByRole('checkbox', { name: new RegExp(T.force) }), id).toHaveProperty('checked', false);
    }
    fireEvent.click(screen.getByRole('radio', { name: PARTS['song-titles'] }));
    fireEvent.click(screen.getByRole('checkbox', { name: new RegExp(T.force) }));
    expect(screen.getByRole('checkbox', { name: new RegExp(T.force) })).toHaveProperty('checked', true);
    fireEvent.click(screen.getByRole('button', { name: T.resetPart }));
    expect(screen.getByRole('checkbox', { name: new RegExp(T.force) })).toHaveProperty('checked', false);
  });

  it('Everything + a font + force: Apply writes the whole-page rule', async () => {
    const fake = await openEditor();
    fireEvent.click(screen.getByRole('radio', { name: PARTS.everything }));
    fireEvent.click(screen.getByRole('button', { name: 'Fraunces' }));
    fireEvent.click(screen.getByRole('checkbox', { name: new RegExp(T.force) }));
    fireEvent.click(screen.getByRole('button', { name: TEXT.apply }));
    await screen.findByText(TEXT.applied);
    const call = fake.calls.find((c) => c.method === 'applyTheme');
    const css = call?.method === 'applyTheme' ? call.files.userCss : '';
    expect(css).toContain('html body *:not(#\\#)');
    expect(css).toContain('font-family: "Fraunces", sans-serif !important');
  });

  it('ticking force alone is kept as a change, and unticking it removes the part again', async () => {
    await openEditor();
    fireEvent.click(screen.getByRole('radio', { name: PARTS.cards }));
    const box = () => screen.getByRole('checkbox', { name: new RegExp(T.force) });
    fireEvent.click(box());
    expect(screen.getByRole('button', { name: T.resetPart })).toHaveProperty('disabled', false);
    fireEvent.click(box());
    expect(screen.getByRole('button', { name: T.resetPart })).toHaveProperty('disabled', true);
  });
});
