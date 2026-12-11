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

/**
 * Opens a screen the way the owner does: house icon, then the tile on Home (the top bar holds only Home and Settings).
 * Works in the WebdriverIO global `$` world, so it takes the element function as an argument.
 *
 * @example
 * await openScreen($, 'My designs');
 */
export async function openScreen($: (selector: string) => ChainablePromiseElement, name: string): Promise<void> {
  const home = $('button[aria-label="Home"]');
  if ((await home.getAttribute('aria-current')) !== 'page') await home.click();
  await $(`button[aria-label="${name}"]`).click();
}
