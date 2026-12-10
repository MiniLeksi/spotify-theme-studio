// Integration: the fake spicetify really records calls and plays back scripted results.
// Every later test of apply/restore error paths relies on this, so its own behaviour is pinned here.
import { spawnSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { createFakeSpicetify, FAKE_SPICETIFY_BIN, type FakeSpicetify } from '../fixtures/fake-spicetify';

let fake: FakeSpicetify | undefined;
afterEach(() => {
  fake?.dispose();
  fake = undefined;
});

function run(args: string[], env: NodeJS.ProcessEnv) {
  const result = spawnSync(FAKE_SPICETIFY_BIN, args, { env, encoding: 'utf8', windowsHide: true });
  if (result.error) throw result.error; // e.g. the fake wasn't built
  return result;
}

describe('fake spicetify', () => {
  it('records every call with its arguments, in order, in calls.jsonl', () => {
    fake = createFakeSpicetify();
    const env = { ...process.env, ...fake.env };
    run(['config', 'current_theme', 'ThemeStudio', 'color_scheme', 'dawn sky'], env);
    run(['apply'], env);
    expect(fake.calls()).toEqual([['config', 'current_theme', 'ThemeStudio', 'color_scheme', 'dawn sky'], ['apply']]);
  });

  it('answers like a healthy Spicetify 2.46.7 when nothing is scripted', () => {
    fake = createFakeSpicetify();
    const result = run(['-v'], { ...process.env, ...fake.env });
    expect(result.status).toBe(0);
    expect(result.stdout).toBe('2.46.7\n');
  });

  it('plays back a scripted failure: exit code, stdout and stderr', () => {
    fake = createFakeSpicetify();
    fake.script({ apply: { exit: 1, stdout: 'checking…\n', stderr: 'error: Spotify version not supported' } });
    const result = run(['apply'], { ...process.env, ...fake.env });
    expect(result.status).toBe(1);
    expect(result.stdout).toBe('checking…\n');
    expect(result.stderr).toBe('error: Spotify version not supported');
    expect(fake.calls()).toEqual([['apply']]);
  });

  it('fails loudly (exit 3) when the test forgot to give it a state folder', () => {
    const env = { ...process.env };
    delete env.FAKE_SPICETIFY_STATE_DIR;
    const result = run(['apply'], env);
    expect(result.status).toBe(3);
    expect(result.stderr).toContain('FAKE_SPICETIFY_STATE_DIR is not set');
  });

  it('fails loudly (exit 3) on a broken scenario.json instead of guessing', () => {
    fake = createFakeSpicetify();
    writeFileSync(join(fake.stateDir, 'scenario.json'), '{oops');
    const result = run(['apply'], { ...process.env, ...fake.env });
    expect(result.status).toBe(3);
    expect(result.stderr).toContain('bad scenario.json');
  });
});
