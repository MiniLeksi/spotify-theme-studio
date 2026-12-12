// Helpers for the system-test setup (wdio.conf.ts), kept apart so an integration test can check them
// (tests/integration/system-harness.test.ts) without starting WebdriverIO.
import { spawnSync } from 'node:child_process';
import { SevereServiceError } from 'webdriverio';
import type { ChainablePromiseElement } from 'webdriverio';

/**
 * Runs a command to completion and returns its trimmed output. When it fails it throws a `SevereServiceError`, the
 * one error WebdriverIO treats as "stop the whole run": an ordinary error during setup is only logged, and the tests
 * would then run against whatever old copy of the app is on disk.
 *
 * @example
 * runOrThrow('Building the fake spicetify', 'cargo', ['build', '--quiet']);
 */
export function runOrThrow(
  what: string,
  command: string,
  args: string[],
  options: { cwd?: string; env?: NodeJS.ProcessEnv } = {},
): string {
  const result = spawnSync(command, args, {
    cwd: options.cwd,
    env: options.env,
    encoding: 'utf8',
    shell: false,
    windowsHide: true,
  });
  if (result.status !== 0) {
    throw new SevereServiceError(`${what} failed (exit ${String(result.status)}):\n${result.stdout}\n${result.stderr}`);
  }
  return result.stdout.trim();
}

/** The port of the fake update server in `update.spec.ts`; `wdio.conf.ts` hands the matching address to the app. */
export const UPDATE_PORT = 4017;

/** The port the test app's Spotify-button helper listens on, so it never meets the owner's own helper. */
export const BUTTON_PORT = 4018;

/**
 * Opens a menu the way the owner does: back to the studio (house icon) if Settings is showing, then a click on the menu's name in the
 * left column, unless it is already dropped open.
 * Works in the WebdriverIO global `$` world, so it takes the element function as an argument.
 *
 * @example
 * await openScreen($, 'My designs');
 */
export async function openScreen($: (selector: string) => ChainablePromiseElement, name: string): Promise<void> {
  const home = $('button[aria-label="Home"]');
  if ((await home.getAttribute('aria-current')) !== 'page') await home.click();
  const header = $(`button[aria-label="${name}"]`);
  if ((await header.getAttribute('aria-expanded')) !== 'true') await header.click();
}
