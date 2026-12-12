// @vitest-environment jsdom
// The welcome (I-008 U-04, calmed on 2026-12-12): "Welcome Johnny, to Morphfy JS Atelier" in the app theme's colours, no drips; any click or key skips it; it never blocks clicks.
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { WELCOME_TEXT as T } from './messages';
import { Welcome, WELCOME_MS } from './Welcome';

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('Welcome', () => {
  it('greets by name, with the app name smaller underneath', () => {
    render(<Welcome name="Johnny" onDone={() => undefined} />);
    expect(document.querySelector('.welcome-text')?.textContent).toBe('Welcome Johnny');
    expect(document.querySelector('.welcome-to')?.textContent).toBe('to Morphfy JS Atelier');
  });

  it('shows the two lines and nothing else (no "click to skip" hint)', () => {
    render(<Welcome name="Johnny" onDone={() => undefined} />);
    expect(screen.getByRole('region', { name: T.label }).textContent).toBe('Welcome Johnnyto Morphfy JS Atelier');
  });

  it('without a name it just says welcome', () => {
    render(<Welcome name="  " onDone={() => undefined} />);
    expect(document.querySelector('.welcome-text')?.textContent).toBe('Welcome');
  });

  it('regression: no blood drips under the words', () => {
    render(<Welcome name="Johnny" onDone={() => undefined} />);
    expect(document.querySelectorAll('.drip')).toHaveLength(0);
  });

  it('goes away by itself after a few seconds', () => {
    const onDone = vi.fn();
    render(<Welcome name="Johnny" onDone={onDone} />);
    act(() => {
      vi.advanceTimersByTime(WELCOME_MS - 1);
    });
    expect(onDone).not.toHaveBeenCalled();
    act(() => {
      vi.advanceTimersByTime(2);
    });
    expect(onDone).toHaveBeenCalledOnce();
  });

  it.each([
    ['a click', () => fireEvent.pointerDown(document.body)],
    ['a key press', () => fireEvent.keyDown(document.body, { key: 'a' })],
  ])('%s skips it, once', (_name, act1) => {
    const onDone = vi.fn();
    render(<Welcome name="Johnny" onDone={onDone} />);
    act1();
    act1();
    act(() => {
      vi.advanceTimersByTime(WELCOME_MS * 2);
    });
    expect(onDone).toHaveBeenCalledOnce();
  });

  it('never blocks the app underneath: the overlay lets clicks through', () => {
    render(<Welcome name="Johnny" onDone={() => undefined} />);
    expect(screen.getByRole('region', { name: T.label }).getAttribute('data-click-through')).toBe('true');
  });

  it('stops listening when it is gone', () => {
    const onDone = vi.fn();
    const { unmount } = render(<Welcome name="Johnny" onDone={onDone} />);
    unmount();
    fireEvent.pointerDown(document.body);
    act(() => {
      vi.advanceTimersByTime(WELCOME_MS * 2);
    });
    expect(onDone).not.toHaveBeenCalled();
  });
});
