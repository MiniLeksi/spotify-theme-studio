// @vitest-environment jsdom
// Budget (docs/reference/testing.md §3): after a colour change the screen's own work (new scheme, readability, React
// update of the preview) fits in one 60 Hz frame, 16 ms, leaving the rest of the 50 ms repaint budget to the browser.
// The full input-to-paint time is measured in a real browser by tests/e2e/one-colour.spec.ts.
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterAll, describe, expect, it } from 'vitest';
import { createFakeAdapters } from '../../src/adapters/fake';
import { App } from '../../src/ui/App';
import { TEXT } from '../../src/ui/messages';
import { expectWithinBudget } from './budget';

afterAll(cleanup);

describe('one-colour preview budget', () => {
  it('updates the preview for a new colour within one frame (16 ms)', async () => {
    render(<App adapters={createFakeAdapters()} />);
    await screen.findByText('Spicetify 2.46.7');
    const field = screen.getByRole('textbox', { name: TEXT.hexLabel });
    const preview = screen.getByTestId('preview');
    // A different colour every run, so no run is a no-op that React can skip.
    let i = 0;
    expectWithinBudget(
      'colour change → preview updated',
      () => {
        i += 1;
        fireEvent.change(field, { target: { value: (0x100000 + i * 7919).toString(16).slice(-6) } });
      },
      16,
    );
    expect(preview.style.getPropertyValue('--spice-button')).not.toBe('');
  });
});
