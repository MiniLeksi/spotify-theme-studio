// System tests (docs/reference/testing.md §1): the REAL built app, driven through its window.
// Chain: WebdriverIO → tauri-driver (port 4444) → msedgedriver → the app's WebView2.
// The app runs against the fake spicetify and a throwaway data folder (test seams, testing.md §4),
// so these tests can never touch the owner's Spotify or saved themes.
import { spawn, type ChildProcess } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { connect } from 'node:net';
import { fileURLToPath } from 'node:url';
import { BUTTON_PORT, runOrThrow, UPDATE_PORT } from './harness';

const repo = fileURLToPath(new URL('../../', import.meta.url));
// Its own build folder: Windows locks a running .exe, so a Morphfy JS Atelier window the owner left open (built in
// src-tauri/target/debug by `npm run dev` or by hand) would otherwise make the build fail (LNK1104, 2026-12-11).
const target = `${repo}src-tauri\\target\\system-tests`;
const app = `${target}\\debug\\theme-studio.exe`;
const tmp = `${repo}tests\\.tmp\\system`;
const fakeSpicetify = `${repo}tests\\fixtures\\fake-spicetify\\target\\debug\\spicetify.exe`;
const DRIVER_PORT = 4444;

let tauriDriver: ChildProcess | undefined;

/** Resolves once something listens on the port (tauri-driver takes a moment to start). */
async function waitForPort(port: number, timeoutMs: number): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const open = await new Promise<boolean>((resolve) => {
      const socket = connect(port, '127.0.0.1');
      socket.once('connect', () => {
        socket.end();
        resolve(true);
      });
      socket.once('error', () => {
        resolve(false);
      });
    });
    if (open) return;
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error(`tauri-driver did not open port ${String(port)} within ${String(timeoutMs)} ms`);
}

export const config: WebdriverIO.Config = {
  runner: 'local',
  hostname: '127.0.0.1',
  port: DRIVER_PORT,
  specs: ['./**/*.spec.ts'],
  maxInstances: 1,
  capabilities: [{ 'tauri:options': { application: app } } as WebdriverIO.Capabilities],
  logLevel: 'warn',
  framework: 'mocha',
  reporters: ['spec'],
  mochaOpts: { ui: 'bdd', timeout: 60_000 },

  // Build exactly what the owner would run (bundled UI, not the dev server), plus the fake spicetify.
  onPrepare() {
    rmSync(tmp, { recursive: true, force: true });
    mkdirSync(`${tmp}\\data`, { recursive: true });
    mkdirSync(`${tmp}\\fake-spicetify`, { recursive: true });
    // A pretend desktop Spotify (an empty Spotify.exe and a prefs file) for the whole run: without one the app's guide
    // (I-005 U-04) would cover the window and block every click.
    mkdirSync(`${tmp}\\data\\Spotify`, { recursive: true });
    writeFileSync(`${tmp}\\data\\Spotify\\Spotify.exe`, '');
    writeFileSync(`${tmp}\\data\\Spotify\\prefs`, 'app.last-launched-version="1.3.13.2972.g6a2b09af"\n');
    // On GitHub the build is done beforehand as administrator and the tests run as an ordinary user (scripts/system-as-ordinary-user.ps1).
    if (process.env['THEME_STUDIO_PREBUILT']) return;
    runOrThrow(
      'Building the app (tauri build --debug --no-bundle)',
      process.execPath,
      [
        `${repo}node_modules\\@tauri-apps\\cli\\tauri.js`,
        'build',
        '--debug',
        '--no-bundle',
        // This test build may talk to the local fake update server over plain http; the real app may not.
        '--config',
        JSON.stringify({ plugins: { updater: { dangerousInsecureTransportProtocol: true } } }),
      ],
      { cwd: repo, env: { ...process.env, CARGO_TARGET_DIR: target } },
    );
    runOrThrow(
      'Building the fake spicetify',
      'cargo',
      ['build', '--quiet', '--manifest-path', `${repo}tests\\fixtures\\fake-spicetify\\Cargo.toml`],
      { cwd: repo },
    );
  },

  // tauri-driver starts the app; the app inherits these variables (the test seams).
  async beforeSession() {
    const edgeDriver = runOrThrow(
      'Getting the matching Edge WebDriver',
      'powershell',
      ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', `${repo}scripts\\get-edgedriver.ps1`],
      { cwd: repo },
    );
    tauriDriver = spawn('tauri-driver', ['--port', String(DRIVER_PORT), '--native-driver', edgeDriver], {
      stdio: ['ignore', 'inherit', 'inherit'],
      windowsHide: true,
      env: {
        ...process.env,
        THEME_STUDIO_DATA_DIR: `${tmp}\\data`,
        THEME_STUDIO_SPICETIFY_BIN: fakeSpicetify,
        FAKE_SPICETIFY_STATE_DIR: `${tmp}\\fake-spicetify`,
        THEME_STUDIO_BUTTON_PORT: String(BUTTON_PORT),
        THEME_STUDIO_UPDATE_URL: `http://127.0.0.1:${String(UPDATE_PORT)}/latest.json`,
      },
    });
    await waitForPort(DRIVER_PORT, 15_000);
  },

  // The WebDriver session can start before the window has loaded its page, and so before Tauri's IPC bridge exists.
  // A spec that calls the bridge at once (apply.spec.ts) then failed every call within 81 ms (seen once in test:all,
  // 2026-12-11), so every spec starts only when the page is complete and the bridge is there.
  async before(_capabilities: unknown, _specs: string[], browser: WebdriverIO.Browser) {
    await browser.waitUntil(
      () => browser.execute(() => document.readyState === 'complete' && '__TAURI_INTERNALS__' in window),
      { timeout: 15_000, interval: 50, timeoutMsg: 'The app window did not finish loading its page within 15 s' },
    );
  },

  afterSession() {
    tauriDriver?.kill();
    tauriDriver = undefined;
  },
};
