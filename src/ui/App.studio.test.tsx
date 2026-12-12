// @vitest-environment jsdom
// The one-page studio (I-015): a column of menus that drop open and fold away, and one Spotify preview that shows the changes of
// every menu at once. The top bar holds only a house icon, the app name and a settings icon (I-014).
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createFakeAdapters, HEALTHY_ENVIRONMENT } from '../adapters/fake';
import { App, type View } from './App';
import { HOME_TEXT, MENUS_TEXT, STUDIO_TEXT, TEXT } from './messages';
import { homeTile, menuColumn, openScreen } from './navigate.testkit';

beforeEach(() => {
  window.localStorage.clear();
});
afterEach(cleanup);

async function open(start: View = 'home', fake = createFakeAdapters()) {
  render(<App adapters={fake} start={start} />);
  await screen.findByText('Spicetify 2.46.7');
  return fake;
}
const bar = () => within(document.querySelector<HTMLElement>('header.strip-top') as HTMLElement);
const MENUS = ['One colour', 'Photo', 'Templates', 'Part editor', 'Icons', 'Menus', 'My designs'];
const preview = () => screen.getByTestId('preview');
const expanded = (name: string) => homeTile(name).getAttribute('aria-expanded');

describe('top bar', () => {
  it('holds a house icon, the app name and a settings icon, and nothing else to click', async () => {
    await open();
    expect(
      bar()
        .getAllByRole('button')
        .map((b) => b.getAttribute('aria-label')),
    ).toEqual([HOME_TEXT.nav, 'Settings']);
    for (const name of MENUS) expect(bar().queryByRole('button', { name })).toBeNull();
  });

  it('has no green dot beside the name', async () => {
    await open();
    expect(document.querySelector('header.strip-top .led')).toBeNull();
  });

  it('the house is on the left of the name and the settings icon on the right', async () => {
    await open();
    const order = Array.from(document.querySelectorAll('header.strip-top > *')).map(
      (el) => el.getAttribute('aria-label') ?? el.tagName,
    );
    expect(order[0]).toBe(HOME_TEXT.nav);
    expect(order[order.length - 1]).toBe('Settings');
    expect(order).toContain('H1');
  });

  it('the gear opens Settings, and the gear or the house brings the studio back with its menus as they were', async () => {
    await open('colour');
    fireEvent.click(bar().getByRole('button', { name: 'Settings' }));
    expect(screen.getByRole('region', { name: /settings/i })).toBeTruthy();
    expect(screen.queryByRole('region', { name: STUDIO_TEXT.previewHeading })).toBeNull(); // the studio is out of sight
    fireEvent.click(bar().getByRole('button', { name: HOME_TEXT.nav }));
    expect(screen.getByRole('region', { name: STUDIO_TEXT.previewHeading })).toBeTruthy();
    expect(expanded('One colour')).toBe('true');
    fireEvent.click(bar().getByRole('button', { name: 'Settings' }));
    fireEvent.click(bar().getByRole('button', { name: 'Settings' }));
    expect(screen.getByRole('region', { name: STUDIO_TEXT.previewHeading })).toBeTruthy();
  });
});

describe('the menus on the left', () => {
  it('lists every menu, all folded, with the Spotify preview already showing', async () => {
    await open();
    for (const name of MENUS) expect(expanded(name)).toBe('false');
    expect(preview()).toBeTruthy();
    expect(screen.queryByRole('textbox', { name: TEXT.hexLabel })).toBeNull(); // nothing is open yet
  });

  it('a menu drops open when clicked and folds away when clicked again', async () => {
    await open();
    fireEvent.click(homeTile('One colour'));
    expect(expanded('One colour')).toBe('true');
    expect(screen.getByRole('textbox', { name: TEXT.hexLabel })).toBeTruthy();
    fireEvent.click(homeTile('One colour'));
    expect(expanded('One colour')).toBe('false');
    expect(screen.queryByRole('textbox', { name: TEXT.hexLabel })).toBeNull();
  });

  it('several menus can stay open at once', async () => {
    await open();
    fireEvent.click(homeTile('One colour'));
    fireEvent.click(homeTile('Menus'));
    expect(expanded('One colour')).toBe('true');
    expect(expanded('Menus')).toBe('true');
    expect(screen.getByRole('textbox', { name: TEXT.hexLabel })).toBeTruthy();
    expect(screen.getByRole('region', { name: MENUS_TEXT.title })).toBeTruthy();
  });

  it('the one preview shows the changes of two menus together, and folding a menu keeps its change', async () => {
    await open();
    openScreen('One colour');
    fireEvent.change(screen.getByRole('textbox', { name: TEXT.hexLabel }), { target: { value: 'FF7A1A' } });
    openScreen('Menus');
    fireEvent.click(
      within(screen.getByRole('group', { name: MENUS_TEXT.styleLabel })).getByRole('radio', {
        name: MENUS_TEXT.styles.frosted,
      }),
    );
    const menu = () => document.querySelector<HTMLElement>('[data-testid="preview"] .sp-menu');
    expect(preview().style.getPropertyValue('--spice-button')).toBe('#ff7a1a');
    expect(menu()?.getAttribute('data-glass')).toBe('frosted');
    // Fold both away: nothing is undone.
    fireEvent.click(homeTile('One colour'));
    fireEvent.click(homeTile('Menus'));
    expect(preview().style.getPropertyValue('--spice-button')).toBe('#ff7a1a');
    expect(menu()?.getAttribute('data-glass')).toBe('frosted');
    // And open again: the controls still show what was set.
    fireEvent.click(homeTile('One colour'));
    expect(screen.getByRole<HTMLInputElement>('textbox', { name: TEXT.hexLabel }).value).toBe('ff7a1a');
  });

  it('shows a short note beside a folded menu saying what is set in it', async () => {
    await open();
    expect(menuColumn().getByText(STUDIO_TEXT.summary.colour('#1db954'))).toBeTruthy();
  });

  it('Photo is not available (and says so) when this window cannot read pictures', async () => {
    await open();
    expect(homeTile('Photo')).toHaveProperty('disabled', true);
    expect(menuColumn().getByText(STUDIO_TEXT.soon)).toBeTruthy();
  });

  it('the compare view comes and goes with the Part editor, and a click on a part opens the Part editor', async () => {
    await open();
    expect(screen.queryByRole('group', { name: /close-up/i })).toBeNull();
    fireEvent.click(homeTile('Part editor'));
    expect(screen.getByRole('group', { name: /close-up/i })).toBeTruthy();
    fireEvent.click(homeTile('Part editor')); // folded again: the plain preview is back (owner, 2026-12-12)
    expect(expanded('Part editor')).toBe('false');
    expect(screen.queryByRole('group', { name: /close-up/i })).toBeNull();
    // It can still be asked for without the Part editor.
    fireEvent.click(screen.getByRole('button', { name: STUDIO_TEXT.compare }));
    expect(screen.getByRole('group', { name: /close-up/i })).toBeTruthy();
    fireEvent.click(
      document.querySelector<HTMLElement>('[data-testid="preview"] [data-part="song-titles"]') as HTMLElement,
    );
    expect(expanded('Part editor')).toBe('true');
  });
});

describe('the program keeps its own theme', () => {
  it("regression: picking a Spotify colour never recolours the program's own window", async () => {
    await open('colour');
    const desk = document.querySelector<HTMLElement>('.desk') as HTMLElement;
    const before = desk.getAttribute('style') ?? '';
    fireEvent.change(screen.getByRole('textbox', { name: TEXT.hexLabel }), { target: { value: 'FF7A1A' } });
    expect(desk.getAttribute('style') ?? '').toBe(before);
    expect(desk.style.getPropertyValue('--seed')).toBe(''); // the colour belongs to the Spotify preview only
  });
});

describe('the bottom bar', () => {
  it('shows the Spotify and Spicetify versions as plain small text, with no dots', async () => {
    await open();
    expect(screen.getByText('Spotify 1.3.13')).toBeTruthy();
    expect(document.querySelector('.status .light')).toBeNull();
    expect(document.querySelector('.status-line-off')).toBeNull();
  });

  it('marks a line that is not ready by colouring its words, not with a dot', async () => {
    render(<App adapters={createFakeAdapters({ ...HEALTHY_ENVIRONMENT, spicetifyVersion: null })} start="home" />);
    await screen.findByText('Spotify 1.3.13');
    expect(document.querySelector('.status .light')).toBeNull();
    expect(document.querySelectorAll('.status-line-off').length).toBeGreaterThan(0);
  });
});

describe('the preview card', () => {
  it('holds Apply and its answer at the top right, and the bottom bar only the status lights', async () => {
    const fake = await open();
    const stage = within(screen.getByRole('region', { name: STUDIO_TEXT.previewHeading }));
    expect(document.querySelector('footer .apply')).toBeNull();
    fireEvent.click(stage.getByRole('button', { name: TEXT.apply }));
    await waitFor(() => {
      expect(fake.calls.some((c) => c.method === 'applyTheme')).toBe(true);
    });
    expect(await stage.findByText(TEXT.applied)).toBeTruthy();
  });

  it('keeps the preview showing while Settings is open elsewhere (Settings has the whole window)', async () => {
    await open();
    fireEvent.click(bar().getByRole('button', { name: 'Settings' }));
    expect(screen.queryByRole('button', { name: TEXT.apply })).toBeNull();
  });
});

describe('My designs holds "Last applied"', () => {
  it('re-applying the last design reports the result beside Apply', async () => {
    const fake = await open('colour');
    fireEvent.click(screen.getByRole('button', { name: TEXT.apply }));
    await waitFor(() => {
      expect(fake.calls.some((c) => c.method === 'applyTheme')).toBe(true);
    });
    openScreen('My designs');
    const last = within(await screen.findByLabelText(HOME_TEXT.last));
    const stage = within(screen.getByRole('region', { name: STUDIO_TEXT.previewHeading }));
    expect(last.getByText('One colour #1db954 (dark)')).toBeTruthy();
    fireEvent.click(await last.findByRole('button', { name: HOME_TEXT.applyAgain }));
    expect(await stage.findByText(TEXT.applied)).toBeTruthy(); // the answer shows beside Apply, top right of the preview
  });
});
