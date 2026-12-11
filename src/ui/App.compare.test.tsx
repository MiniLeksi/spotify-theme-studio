// @vitest-environment jsdom
// The compare view (I-006 U-05): original | kept | change, in three layouts, with Keep and Undo.
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { createFakeAdapters } from '../adapters/fake';
import { App } from './App';
import { COMPARE_TEXT as C, INSPECTOR_TEXT as T } from './messages';

afterEach(cleanup);

async function open() {
  render(<App adapters={createFakeAdapters()} />);
  await screen.findByText('Spicetify 2.46.7');
  fireEvent.click(screen.getByRole('button', { name: T.partEditor }));
  fireEvent.click(screen.getByRole('radio', { name: 'Song titles' }));
}

const size = (testId: string) =>
  document.querySelector<HTMLElement>(`[data-testid="${testId}"] [data-part="song-titles"]`)?.style.fontSize ?? '';
const sample = (label: string) => within(screen.getByTestId(`sample-${label}`)).getByText('Night Drive');
const grow = () => {
  fireEvent.change(screen.getByRole('slider', { name: /^Size/ }), { target: { value: '30' } });
};

describe('compare view', () => {
  it('starts as close-up: three samples of the selected part and one big preview', async () => {
    await open();
    expect(screen.getByRole('radio', { name: C.layouts.closeup })).toHaveProperty('checked', true);
    grow();
    expect(sample(C.original).style.fontSize).toBe('');
    expect(sample(C.current).style.fontSize).toBe('');
    expect(sample(C.change).style.fontSize).toBe('24px');
    expect(size('preview')).toBe('24px');
  });

  it('Keep change makes the kept version follow the change; Undo drops a change', async () => {
    await open();
    const keep = screen.getByRole('button', { name: C.keep });
    const undo = screen.getByRole('button', { name: C.undo });
    expect(keep).toHaveProperty('disabled', true);
    grow();
    expect(keep).toHaveProperty('disabled', false);
    expect(screen.getByText(C.pending)).toBeTruthy();
    fireEvent.click(keep);
    expect(sample(C.current).style.fontSize).toBe('24px');
    expect(keep).toHaveProperty('disabled', true);
    fireEvent.change(screen.getByRole('slider', { name: /^Size/ }), { target: { value: '50' } });
    expect(sample(C.change).style.fontSize).toBe('40px');
    fireEvent.click(undo);
    expect(sample(C.change).style.fontSize).toBe('24px');
    expect(size('preview')).toBe('24px');
  });

  it('side by side shows three different states of the same part', async () => {
    await open();
    grow();
    fireEvent.click(screen.getByRole('radio', { name: C.layouts.three }));
    expect(size('preview-original')).toBe('');
    expect(size('preview-current')).toBe('');
    expect(size('preview')).toBe('24px');
    // Only the change is clickable.
    expect(screen.getByTestId('preview').className).toMatch(/pickable/);
    expect(screen.getByTestId('preview-original').className).not.toMatch(/pickable/);
  });

  it('the slider layout overlays Original Spotify (or the kept version) on the change', async () => {
    await open();
    grow();
    fireEvent.click(screen.getByRole('radio', { name: C.layouts.slider }));
    expect(size('preview')).toBe('24px');
    expect(size('preview-before')).toBe('');
    fireEvent.click(screen.getByRole('radio', { name: C.against.current }));
    expect(size('preview-before')).toBe('');
    fireEvent.click(screen.getByRole('button', { name: C.keep }));
    expect(size('preview-before')).toBe('24px');
  });

  it('the original has Spotify’s own green, whatever colour the design uses', async () => {
    await open();
    fireEvent.click(screen.getByRole('button', { name: 'One colour' }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Colour code' }), { target: { value: 'ff7a1a' } });
    fireEvent.click(screen.getByRole('button', { name: T.partEditor }));
    fireEvent.click(screen.getByRole('radio', { name: C.layouts.three }));
    expect(screen.getByTestId('preview-original').style.getPropertyValue('--spice-button')).toBe('#1db954');
    expect(screen.getByTestId('preview').style.getPropertyValue('--spice-button')).toBe('#ff7a1a');
  });
});
