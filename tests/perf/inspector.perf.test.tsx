// @vitest-environment jsdom
// Budget (testing.md §3, I-006 U-03): a part change (the screen's own work: new style, readability check, preview update)
// fits in one 60 Hz frame (16 ms); tests/e2e/part-editor.spec.ts measures input-to-paint (< 50 ms) in a real browser.
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterAll, describe, expect, it } from 'vitest';
import { createFakeAdapters } from '../../src/adapters/fake';
import { App } from '../../src/ui/App';
import { openScreen } from '../../src/ui/navigate.testkit';
import { INSPECTOR_TEXT } from '../../src/ui/messages';
import { expectWithinBudget } from './budget';

afterAll(cleanup);

describe('part editor budget', () => {
  it('draws a size change in the preview within one frame (16 ms)', async () => {
    render(<App adapters={createFakeAdapters()} />);
    await screen.findByText('Spicetify 2.46.7');
    openScreen(INSPECTOR_TEXT.partEditor);
    const slider = screen.getByRole('slider', { name: /^Size/ });
    const title = document.querySelector<HTMLElement>('[data-testid="preview"] [data-part="song-titles"]');
    let i = 0;
    expectWithinBudget(
      'part size change → preview updated',
      () => {
        i += 1;
        fireEvent.change(slider, { target: { value: String(10 + (i % 60)) } });
      },
      16,
    );
    expect(title?.style.fontSize).not.toBe('');
  });
});
