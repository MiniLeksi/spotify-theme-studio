// System tests (docs/reference/testing.md §1): the REAL built app, driven through its window.
// Chain: WebdriverIO → tauri-driver (port 4444) → msedgedriver → the app's WebView2.
// The app runs against the fake spicetify and a throwaway data folder (test seams, testing.md §4),
// so these tests can never touch the owner's Spotify or saved themes.
import { spawn, spawnSync, type ChildProcess } from 'node:child_process';
import { mkdirSync, rmSync } from 'node:fs';
import { connect } from 'node:net';
import { fileURLToPath } from 'node:url';

const repo = fileURLToPath(new URL('../../', import.meta.url));
const app = `${repo}src-tauri\\target\\debug\\theme-studio.exe`;
const tmp = `${repo}tests\\.tmp\\system`;
const fakeSpicetify = `${repo}tests\\fixtures\\fake-spicetify\\target\\debug\\spicetify.exe`;
const DRIVER_PORT = 4444;

let tauriDriver: ChildProcess | undefined;

/** Runs a command to completion, streaming its output; throws with a clear message on failure. */
function runOrThrow(what: string, command: string, args: string[]): string {
  const result = spawnSync(command, args, { cwd: repo, encoding: 'utf8', shell: false, windowsHide: true });
  if (result.status !== 0) {
    throw new Error(`${what} failed (exit ${String(result.status)}):\n${result.stdout}\n${result.stderr}`);
  }
  return result.stdout.trim();
}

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
    runOrThrow('Building the app (tauri build --debug --no-bundle)', process.execPath, [
      `${repo}node_modules\\@tauri-apps\\cli\\tauri.js`,
      'build',
      '--debug',
      '--no-bundle',
    ]);
    runOrThrow('Building the fake spicetify', 'cargo', [
      'build',
      '--quiet',
      '--manifest-path',
      `${repo}tests\\fixtures\\fake-spicetify\\Cargo.toml`,
    ]);
  },

  // tauri-driver starts the app; the app inherits these variables (the test seams).
  async beforeSession() {
    const edgeDriver = runOrThrow('Getting the matching Edge WebDriver', 'powershell', [
      '-NoProfile',
      '-ExecutionPolicy',
      'Bypass',
      '-File',
      `${repo}scripts\\get-edgedriver.ps1`,
    ]);
    tauriDriver = spawn('tauri-driver', ['--port', String(DRIVER_PORT), '--native-driver', edgeDriver], {
      stdio: ['ignore', 'inherit', 'inherit'],
      windowsHide: true,
      env: {
        ...process.env,
        THEME_STUDIO_DATA_DIR: `${tmp}\\data`,
        THEME_STUDIO_SPICETIFY_BIN: fakeSpicetify,
        FAKE_SPICETIFY_STATE_DIR: `${tmp}\\fake-spicetify`,
      },
    });
    await waitForPort(DRIVER_PORT, 15_000);
  },

  afterSession() {
    tauriDriver?.kill();
    tauriDriver = undefined;
  },
};
