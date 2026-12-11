// @vitest-environment jsdom
// Fonts in the part editor (I-006 U-04): bundled, Windows and Google fonts; Apply embeds the files.
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { createFakeAdapters, FAKE_FONT_URI } from '../adapters/fake';
import { App } from './App';
import { openScreen } from './navigate.testkit';
import { ERROR_MESSAGES, FONT_TEXT as F, INSPECTOR_TEXT as T, TEXT } from './messages';

afterEach(cleanup);

async function open(fake = createFakeAdapters()) {
  render(<App adapters={fake} />);
  await screen.findByText('Spicetify 2.46.7');
  openScreen(T.partEditor);
  fireEvent.click(screen.getByRole('radio', { name: 'Song titles' }));
  return fake;
}

const title = () => document.querySelector<HTMLElement>('[data-testid="preview"] [data-part="song-titles"]');
const sourceTab = (name: string) => screen.getByRole('radio', { name });

describe('font picker', () => {
  it('shows the part is using Spotify’s own font until one is picked, and only for parts that allow fonts', async () => {
    await open();
    expect(screen.getByText(F.spotifyOwn)).toBeTruthy();
    fireEvent.click(screen.getByRole('radio', { name: 'Cards' }));
    expect(screen.queryByText(F.spotifyOwn)).toBeNull();
  });

  it('picks a built-in font: the preview uses it and its file is read for the window', async () => {
    const fake = await open();
    fireEvent.click(screen.getByRole('button', { name: 'Fraunces' }));
    expect(title()?.style.fontFamily).toMatch(/Fraunces/);
    expect(screen.getByText(`${F.using}: Fraunces`)).toBeTruthy();
    await waitFor(() => {
      expect(fake.calls).toContainEqual({ method: 'readAsset', path: 'assets/fonts/fraunces.woff2' });
    });
    await waitFor(() => {
      expect(document.querySelector('style')?.textContent).toContain('font-family: "Fraunces"');
    });
  });

  it('lists the fonts installed in Windows and uses one by name', async () => {
    const fake = await open();
    fireEvent.click(sourceTab(F.tabs.windows));
    fireEvent.click(await screen.findByRole('button', { name: 'Georgia' }));
    expect(title()?.style.fontFamily).toMatch(/Georgia/);
    expect(fake.calls.some((c) => c.method === 'readAsset')).toBe(false);
  });

  it('searches Google Fonts, downloads the pick and uses it', async () => {
    const fake = await open();
    fireEvent.click(sourceTab(F.tabs.google));
    fireEvent.change(screen.getByRole('searchbox', { name: F.searchLabel }), { target: { value: 'lob' } });
    fireEvent.click(screen.getByRole('button', { name: F.search }));
    fireEvent.click(await screen.findByRole('button', { name: `${F.use} Lobster` }));
    await screen.findByText(F.licence);
    expect(title()?.style.fontFamily).toMatch(/Lobster/);
    expect(fake.calls).toContainEqual({ method: 'downloadGoogleFont', family: 'Lobster', weights: [400] });
  });

  it('offline: Google search says it needs the internet, and built-in and Windows fonts still work', async () => {
    const fake = createFakeAdapters();
    fake.fail('searchGoogleFonts', { kind: 'offline', detail: 'unplugged' });
    await open(fake);
    fireEvent.click(sourceTab(F.tabs.google));
    fireEvent.change(screen.getByRole('searchbox', { name: F.searchLabel }), { target: { value: 'lob' } });
    fireEvent.click(screen.getByRole('button', { name: F.search }));
    const status = await screen.findByText(new RegExp(ERROR_MESSAGES.offline.message));
    expect(status.textContent).toContain('built-in and Windows fonts still work');
    fireEvent.click(sourceTab(F.tabs.windows));
    expect(await screen.findByRole('button', { name: 'Arial' })).toBeTruthy();
    fireEvent.click(sourceTab(F.tabs.bundled));
    expect(screen.getByRole('button', { name: 'Inter' })).toBeTruthy();
  });

  it('tells the owner when a search finds nothing', async () => {
    await open();
    fireEvent.click(sourceTab(F.tabs.google));
    fireEvent.change(screen.getByRole('searchbox', { name: F.searchLabel }), { target: { value: 'zzz' } });
    fireEvent.click(screen.getByRole('button', { name: F.search }));
    expect(await screen.findByText(F.noResults)).toBeTruthy();
  });

  it('Apply reads every used font file and embeds one @font-face per font in user.css', async () => {
    const fake = await open();
    fireEvent.click(screen.getByRole('button', { name: 'Inter' }));
    fireEvent.click(screen.getByRole('radio', { name: 'Big headings (playlist and album names)' }));
    fireEvent.click(sourceTab(F.tabs.google));
    fireEvent.change(screen.getByRole('searchbox', { name: F.searchLabel }), { target: { value: 'lob' } });
    fireEvent.click(screen.getByRole('button', { name: F.search }));
    fireEvent.click(await screen.findByRole('button', { name: `${F.use} Lobster` }));
    await screen.findByText(F.licence);
    fireEvent.click(screen.getByRole('button', { name: TEXT.apply }));
    await screen.findByText(TEXT.applied);
    const apply = fake.calls.find((c) => c.method === 'applyTheme');
    const css = apply?.method === 'applyTheme' ? apply.files.userCss : '';
    expect(css.match(/@font-face/g)).toHaveLength(2);
    expect(css).toContain('font-family: "Inter"');
    expect(css).toContain('font-family: "Lobster"');
    expect(css).toContain(FAKE_FONT_URI);
  });

  it('Apply shows a failed font read in plain words and applies nothing', async () => {
    const fake = await open();
    fireEvent.click(screen.getByRole('button', { name: 'Inter' }));
    fake.fail('readAsset', { kind: 'file-io', detail: 'gone' });
    fireEvent.click(screen.getByRole('button', { name: TEXT.apply }));
    expect(await screen.findByText(new RegExp(ERROR_MESSAGES['file-io'].message))).toBeTruthy();
    expect(fake.calls.some((c) => c.method === 'applyTheme')).toBe(false);
  });

  it('"back to normal" drops the part’s font again', async () => {
    await open();
    fireEvent.click(screen.getByRole('button', { name: 'Fraunces' }));
    const row = screen.getByText(F.font, { selector: '.field-label' });
    fireEvent.click(within(row).getByRole('button', { name: new RegExp(T.useDefault) }));
    expect(title()?.style.fontFamily).toBe('');
  });
});
