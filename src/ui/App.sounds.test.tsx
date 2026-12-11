// @vitest-environment jsdom
// Sounds in the app (I-008 U-05): the duck quacks on Apply, surprises follow ordinary actions, one switch mutes it all.
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createFakeAdapters } from '../adapters/fake';
import { App } from './App';
import { SETTINGS_TEXT, TEXT } from './messages';
import type { SoundId, SoundPlayer } from './sounds';

beforeEach(() => {
  window.localStorage.clear();
});
afterEach(cleanup);

function spy() {
  const log = { played: [] as SoundId[], surprises: 0, unlocked: 0, enabled: [] as boolean[] };
  const player: SoundPlayer = {
    unlock: () => {
      log.unlocked++;
    },
    play: (id) => void log.played.push(id),
    surprise: () => {
      log.surprises++;
      return undefined;
    },
    setEnabled: (value) => void log.enabled.push(value),
  };
  return { log, player };
}

async function open(player: SoundPlayer) {
  render(<App adapters={createFakeAdapters()} sounds={player} />);
  await screen.findByText('Spicetify 2.46.7');
}

describe('sounds in the app', () => {
  it('the duck quacks when Apply is pressed', async () => {
    const { log, player } = spy();
    await open(player);
    fireEvent.click(screen.getByRole('button', { name: TEXT.apply }));
    await waitFor(() => {
      expect(screen.getByText(TEXT.applied)).toBeTruthy();
    });
    expect(log.played).toEqual(['quack']);
  });

  it('the first click or key press unlocks sound (nothing plays before)', async () => {
    const { log, player } = spy();
    await open(player);
    expect(log.unlocked).toBe(0);
    fireEvent.pointerDown(document.body);
    expect(log.unlocked).toBe(1);
  });

  it('ordinary actions roll the dice for a surprise (picking a colour, switching dark/light)', async () => {
    const { log, player } = spy();
    await open(player);
    fireEvent.change(document.querySelector('input[type=color]') as HTMLInputElement, { target: { value: '#ff00aa' } });
    fireEvent.click(screen.getByRole('radio', { name: TEXT.light }));
    expect(log.surprises).toBe(2);
  });

  it('the Settings switch is passed on to the player, and is on by default', async () => {
    const { log, player } = spy();
    render(<App adapters={createFakeAdapters()} window={undefined} sounds={player} />);
    await screen.findByText('Spicetify 2.46.7');
    expect(log.enabled.at(-1)).toBe(true);
  });

  it('switching Sounds off in Settings mutes the player, and the choice is remembered', async () => {
    const { log, player } = spy();
    await open(player);
    fireEvent.click(screen.getByRole('button', { name: SETTINGS_TEXT.open }));
    fireEvent.click(screen.getByRole('checkbox', { name: SETTINGS_TEXT.sounds }));
    expect(log.enabled.at(-1)).toBe(false);
    cleanup();
    const second = spy();
    await open(second.player);
    expect(second.log.enabled.at(-1)).toBe(false);
  });

  it('without a player (the small UI tests) the app is silent and still works', async () => {
    render(<App adapters={createFakeAdapters()} />);
    await screen.findByText('Spicetify 2.46.7');
    fireEvent.click(screen.getByRole('button', { name: TEXT.apply }));
    await waitFor(() => {
      expect(screen.getByText(TEXT.applied)).toBeTruthy();
    });
  });
});
