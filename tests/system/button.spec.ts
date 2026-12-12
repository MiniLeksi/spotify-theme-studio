// The Morphfy JS Atelier button in Spotify (I-008 U-07, ADR-0025) in the REAL built app: Settings adds it (fake spicetify), the
// real waiting helper starts, a press "from Spotify" brings the open window up instead of starting a second app, a web
// page is refused, and removing the button stops the helper.
import { $, browser, expect } from '@wdio/globals';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { BUTTON_PORT } from './harness';

const tmp = fileURLToPath(new URL('../.tmp/system/', import.meta.url));
const extension = `${tmp}data\\spicetify\\Extensions\\theme-studio-button.js`;
const autostart = `${tmp}data\\ThemeStudio\\button-autostart.txt`;
const helper = `http://127.0.0.1:${String(BUTTON_PORT)}`;
const spotify = 'https://xpui.app.spotify.com';

// Which window is in front only means something on a desktop someone could be sitting at. GitHub's test machine runs the
// app as a throwaway user without one (scripts/system-as-ordinary-user.ps1, which sets THEME_STUDIO_PREBUILT).
const noDesktop = Boolean(process.env.THEME_STUDIO_PREBUILT);
const answers = async () => {
  try {
    return await (await fetch(`${helper}/ping`)).text();
  } catch {
    return undefined;
  }
};
const press = async (origin: string) => (await fetch(`${helper}/open`, { method: 'POST', headers: { origin } })).status;
/** How many copies of the built test app are running (the app itself, plus the helper). */
const copies = () =>
  Number(
    execFileSync('powershell.exe', [
      '-NoProfile',
      '-Command',
      "@(Get-Process theme-studio -ErrorAction SilentlyContinue | Where-Object { $_.Path -like '*system-tests*' }).Count",
    ])
      .toString()
      .trim(),
  );

/** The program that owns the window in front of everything else. */
const inFront = () =>
  execFileSync('powershell.exe', [
    '-NoProfile',
    '-Command',
    'Add-Type -Name W -Namespace N -MemberDefinition \'[DllImport("user32.dll")] public static extern System.IntPtr GetForegroundWindow(); [DllImport("user32.dll")] public static extern int GetWindowThreadProcessId(System.IntPtr h, out int id);\'; $id = 0; [N.W]::GetWindowThreadProcessId([N.W]::GetForegroundWindow(), [ref]$id) | Out-Null; (Get-Process -Id $id).Path',
  ])
    .toString()
    .trim();

describe('the Morphfy JS Atelier button in Spotify (real app)', () => {
  after(async () => {
    await fetch(`${helper}/quit`, { method: 'POST' }).catch(() => undefined);
  });

  it('Settings adds it: the extension is written and applied, the helper waits and starts with Windows', async () => {
    await $('button[aria-label="Settings"]').click();
    await $('button=Add the button').click();
    await browser.waitUntil(async () => await $('button=Remove the button').isExisting(), {
      timeoutMsg: 'the button was never reported as added',
    });
    expect(existsSync(extension)).toBe(true);
    expect(readFileSync(autostart, 'utf8')).toBe('on');
    await browser.waitUntil(async () => (await answers()) === 'theme-studio-button', {
      timeoutMsg: 'the helper did not start',
    });
  });

  it('a press from Spotify does not start a second app while one is open; a web page is refused', async () => {
    const before = copies();
    expect(await press(spotify)).toBe(200);
    expect(await press('https://example.com')).toBe(403);
    await browser.pause(2000);
    expect(copies()).toBe(before);
  });

  it('regression: a press brings the minimised window back to the front', async function () {
    if (noDesktop) this.skip();
    await browser.minimizeWindow();
    await browser.pause(800);
    expect(inFront()).not.toContain('system-tests');
    expect(await press(spotify)).toBe(200);
    await browser.waitUntil(() => inFront().includes('system-tests'), {
      timeout: 8_000,
      timeoutMsg: 'the window did not come to the front',
    });
  });

  it('removing the button takes the file away and stops the helper', async () => {
    await $('button=Remove the button').click();
    await browser.waitUntil(async () => await $('button=Add the button').isExisting(), {
      timeoutMsg: 'the button was never reported as removed',
    });
    expect(existsSync(extension)).toBe(false);
    expect(readFileSync(autostart, 'utf8')).toBe('off');
    expect(await answers()).toBeUndefined();
  });

  it('regression: the app the button starts opens in front of the window you clicked in', function () {
    if (noDesktop) this.skip();
    const script = fileURLToPath(new URL('./behind-window.ps1', import.meta.url));
    const app = fileURLToPath(new URL('../../src-tauri/target/system-tests/debug/theme-studio.exe', import.meta.url));
    const said = execFileSync('powershell.exe', [
      ...['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', script],
      ...['-App', app, '-Work', `${tmp}front`],
    ])
      .toString()
      .trim();
    expect(said).toBe('in front');
  });
});
