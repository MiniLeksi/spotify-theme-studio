// The system tests must never pass against an old copy of the app. WebdriverIO only logs an ordinary error thrown
// while it prepares (building the app) and then runs the tests anyway; a SevereServiceError stops the whole run.
import { SevereServiceError } from 'webdriverio';
import { describe, expect, it } from 'vitest';
import { runOrThrow } from '../system/harness';

describe('system-test harness', () => {
  it('returns the output of a command that succeeds', () => {
    expect(runOrThrow('Saying hello', process.execPath, ['-e', 'console.log(" hello ")'])).toBe('hello');
  });

  it('regression: a failed build step stops the system tests instead of testing an old copy of the app', () => {
    // Seen 2026-12-11: the owner's open Morphfy JS Atelier window locked theme-studio.exe, the build failed with LNK1104,
    // WebdriverIO logged "Error in hook", tested the old exe and `npm run test:all` still exited 0.
    const failingBuild = () => runOrThrow('Building the app', process.execPath, ['-e', 'process.exit(3)']);
    expect(failingBuild).toThrow(SevereServiceError);
    expect(failingBuild).toThrow('Building the app failed (exit 3)');
  });
});
