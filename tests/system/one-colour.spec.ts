// System test (I-002 U-06): the owner's M1 journey through the real built app. The screen checks the PC, the owner
// picks a colour and presses Apply, and the Rust side writes the theme files and runs the fake spicetify. A pretend
// desktop Spotify (an empty Spotify.exe and a prefs file) is placed in the throwaway data folder for this file only.
import { $, browser, expect } from '@wdio/globals';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const tmp = fileURLToPath(new URL('../.tmp/system/', import.meta.url));
const spotifyDir = `${tmp}data\\Spotify`;
const themeDir = `${tmp}data\\spicetify\\Themes\\ThemeStudio`;
const fakeState = `${tmp}fake-spicetify`;

describe('the One-colour screen in the built app', () => {
  before(async () => {
    mkdirSync(spotifyDir, { recursive: true });
    writeFileSync(`${spotifyDir}\\Spotify.exe`, '');
    writeFileSync(`${spotifyDir}\\prefs`, 'app.last-launched-version="1.3.13.2972.g6a2b09af"\n');
    rmSync(`${fakeState}\\calls.jsonl`, { force: true });
    rmSync(`${fakeState}\\scenario.json`, { force: true });
    // The page checked the PC when it opened; reload so it sees the pretend Spotify.
    await browser.refresh();
    // Skip the welcome like the owner would. (WebDriver's clear() sends no input event, so a re-render caused by the
    // welcome leaving in the middle of typing would put the old text back; real typing is not affected.)
    await $('h1').click();
    await expect($('.welcome')).not.toBeExisting();
    // The app opens on Home; this journey starts at the colour screen.
    await $('button=One colour').click();
  });

  after(() => {
    rmSync(spotifyDir, { recursive: true, force: true });
  });

  it('shows both status lights ready', async () => {
    await expect($('//*[text()="Spotify 1.3.13"]')).toBeDisplayed();
    await expect($('//*[text()="Spicetify 2.46.7"]')).toBeDisplayed();
  });

  it('applies the picked colour: files written, spicetify asked to select and apply, success said plainly', async () => {
    await $('.hex input').setValue('ff7a1a');
    await $('button.apply').click();
    await expect($('[role=status]')).toHaveText('Done. Spotify restarted with your colours.', { wait: 10_000 });

    const colorIni = readFileSync(`${themeDir}\\color.ini`, 'utf8');
    expect(colorIni.split('\n')).toContain('[one-colour-ff7a1a-da00]');
    expect(colorIni).toMatch(/^button\s+= ff7a1a$/m);
    expect(readFileSync(`${themeDir}\\user.css`, 'utf8')).toContain('one-colour-ff7a1a-da00');

    const calls = readFileSync(`${fakeState}\\calls.jsonl`, 'utf8')
      .split('\n')
      .filter((line) => line.length > 0)
      .map((line) => (JSON.parse(line) as { args: string[] }).args);
    expect(calls.slice(-2)).toEqual([
      ['config', 'current_theme', 'ThemeStudio', 'color_scheme', 'one-colour-ff7a1a-da00'],
      ['apply'],
    ]);
  });

  it('explains a failed apply in plain words', async () => {
    writeFileSync(
      `${fakeState}\\scenario.json`,
      JSON.stringify({ commands: { apply: { exit: 1, stderr: 'error: Spotify version not supported' } } }),
    );
    await $('button.apply').click();
    await expect($('[role=status]')).toHaveText(expect.stringContaining('Spicetify couldn’t apply the design.'), {
      wait: 10_000,
    });
    expect(existsSync(`${themeDir}\\color.ini`)).toBe(true);
  });
});
