// @vitest-environment jsdom
// Updating Morphfy JS Atelier itself (I-011 U-02, ADR-0020): checked at start and every 6 hours, one button, plain words.
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createFakeAdapters, HEALTHY_ENVIRONMENT } from '../adapters/fake';
import { App } from './App';
import { APP_UPDATE_TEXT as U, ERROR_MESSAGES } from './messages';

beforeEach(() => {
  window.localStorage.clear();
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const behind = () => createFakeAdapters(HEALTHY_ENVIRONMENT, null, { version: '9.9.9' });
const installs = (fake: ReturnType<typeof createFakeAdapters>) =>
  fake.calls.filter((c) => c.method === 'installUpdate');

describe('the new-version banner', () => {
  it('shows on start when a newer version is published, with one Update now button, and installs nothing by itself', async () => {
    const fake = behind();
    render(<App adapters={fake} />);
    expect(await screen.findByText(U.title)).toBeTruthy();
    expect(screen.getByRole('button', { name: U.now })).toBeTruthy();
    await screen.findByText('Spicetify 2.46.7');
    expect(installs(fake)).toHaveLength(0);
  });

  it('is not there when this is the newest version', async () => {
    const fake = createFakeAdapters();
    render(<App adapters={fake} />);
    await screen.findByText('Spicetify 2.46.7');
    await waitFor(() => {
      expect(fake.calls.some((c) => c.method === 'checkForUpdate')).toBe(true);
    });
    expect(screen.queryByText(U.title)).toBeNull();
  });

  it('one click on Update now installs, and says what is happening', async () => {
    const fake = behind();
    render(<App adapters={fake} />);
    fireEvent.click(await screen.findByRole('button', { name: U.now }));
    await waitFor(() => {
      expect(installs(fake)).toHaveLength(1);
    });
    expect(await screen.findByText(U.installing)).toBeTruthy();
    expect(screen.queryByRole('button', { name: U.now })).toBeNull();
  });

  it('a failed install says so in plain words, keeps the current version, and can be tried again', async () => {
    const fake = behind();
    fake.fail('installUpdate', { kind: 'update-failed', detail: 'signature mismatch 0xdeadbeef at updater.rs' });
    render(<App adapters={fake} />);
    fireEvent.click(await screen.findByRole('button', { name: U.now }));
    const text = `${ERROR_MESSAGES['update-failed'].message} ${ERROR_MESSAGES['update-failed'].action}`;
    expect(await screen.findByText(text)).toBeTruthy();
    expect(document.body.textContent).not.toContain('0xdeadbeef');
    fake.succeed('installUpdate');
    fireEvent.click(screen.getByRole('button', { name: U.now }));
    expect(await screen.findByText(U.installing)).toBeTruthy();
    expect(installs(fake)).toHaveLength(2);
  });

  it('Later hides it until the app is opened again', async () => {
    const fake = behind();
    render(<App adapters={fake} />);
    await screen.findByText(U.title);
    fireEvent.click(screen.getByRole('button', { name: U.later }));
    expect(screen.queryByText(U.title)).toBeNull();
    expect(installs(fake)).toHaveLength(0);
    cleanup();
    render(<App adapters={fake} />);
    expect(await screen.findByText(U.title)).toBeTruthy();
  });

  it('a failed check is silent: no banner and no error', async () => {
    const fake = behind();
    fake.fail('checkForUpdate', { kind: 'offline', detail: 'dns' });
    render(<App adapters={fake} />);
    await screen.findByText('Spicetify 2.46.7');
    await waitFor(() => {
      expect(fake.calls.some((c) => c.method === 'checkForUpdate')).toBe(true);
    });
    expect(screen.queryByText(U.title)).toBeNull();
    expect(document.body.textContent).not.toContain(ERROR_MESSAGES.offline.message);
  });

  it('looks again every 6 hours while the app stays open, so a release made meanwhile is offered', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const fake = createFakeAdapters();
    render(<App adapters={fake} />);
    await screen.findByText('Spicetify 2.46.7');
    expect(screen.queryByText(U.title)).toBeNull();
    fake.publishUpdate({ version: '9.9.9' });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(5 * 60 * 60 * 1000);
    });
    expect(screen.queryByText(U.title)).toBeNull();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(61 * 60 * 1000);
    });
    expect(screen.getByText(U.title)).toBeTruthy();
  });
});

describe('the version line (owner, 2026-12-13)', () => {
  it('says which version of the app this is, beside Spotify’s and Spicetify’s', async () => {
    render(<App adapters={createFakeAdapters()} />);
    expect(await screen.findByText('Morphfy JS Atelier 1.0.0')).toBeTruthy();
  });
});
