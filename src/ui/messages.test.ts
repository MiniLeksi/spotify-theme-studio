import { describe, expect, it } from 'vitest';
import { HEALTHY_ENVIRONMENT } from '../adapters/fake';
import { APP_ERROR_KINDS } from '../adapters/types';
import { ERROR_MESSAGES, statusLines } from './messages';

describe('statusLines', () => {
  it('shows a short Spotify version and the Spicetify version when both are ready', () => {
    expect(statusLines(HEALTHY_ENVIRONMENT)).toEqual([
      { ready: true, label: 'Spotify 1.3.13' },
      { ready: true, label: 'Spicetify 2.46.7' },
    ]);
  });

  it('still counts desktop Spotify as ready when its version cannot be read', () => {
    expect(statusLines({ ...HEALTHY_ENVIRONMENT, spotifyVersion: null })[0]).toEqual({ ready: true, label: 'Spotify' });
  });

  it('tells the owner to install Spotify when it is missing', () => {
    const [spotify] = statusLines({ spotify: 'missing', spotifyVersion: null, spicetifyVersion: '2.46.7' });
    expect(spotify).toEqual({
      ready: false,
      label: 'Spotify not found',
      help: 'Install Spotify from spotify.com, then reopen Morphfy JS Atelier.',
    });
  });

  it('explains the Microsoft Store version and what to do instead', () => {
    const [spotify] = statusLines({ ...HEALTHY_ENVIRONMENT, spotify: 'store' });
    expect(spotify.ready).toBe(false);
    expect(spotify.help).toMatch(/Uninstall it and install Spotify from spotify\.com/);
  });

  it('says Spicetify is missing and how to get it', () => {
    const [, spicetify] = statusLines({ ...HEALTHY_ENVIRONMENT, spicetifyVersion: null });
    expect(spicetify.ready).toBe(false);
    expect(spicetify.label).toBe('Spicetify missing');
    expect(spicetify.help).toMatch(/paste this command/);
    expect(spicetify.showInstallCommand).toBe(true);
  });
});

describe('ERROR_MESSAGES', () => {
  it('has a plain message and a next step for every kind of failure', () => {
    for (const kind of APP_ERROR_KINDS) {
      expect(ERROR_MESSAGES[kind].message, kind).toMatch(/^[A-Z].*\.$/);
      expect(ERROR_MESSAGES[kind].action, kind).toMatch(/^[A-Z].*\.$/);
    }
  });
});
