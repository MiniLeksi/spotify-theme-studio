// Test helper around the fake spicetify (tests/fixtures/fake-spicetify). Gives each test its own state
// folder so tests never share calls.jsonl, and reads the recorded calls back.
import { mkdtempSync, readFileSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

/** Path of the built fake (built by `npm run fake-spicetify:build`, which `test:integration` runs first). */
export const FAKE_SPICETIFY_BIN = fileURLToPath(
  new URL('./fake-spicetify/target/debug/spicetify.exe', import.meta.url),
);

/** One command's scripted answer; see the doc comment in fake-spicetify/src/main.rs. */
export interface FakeReply {
  stdout?: string;
  stderr?: string;
  exit?: number;
  sleepMs?: number;
}

/** A fresh, isolated fake-spicetify state folder. */
export interface FakeSpicetify {
  /** Folder holding calls.jsonl and scenario.json. */
  readonly stateDir: string;
  /** Environment to pass to whatever spawns the fake. */
  readonly env: { FAKE_SPICETIFY_STATE_DIR: string };
  /** Script the answers, keyed by the first argument (`apply`, `-v`, …). */
  script(commands: Record<string, FakeReply>): void;
  /** The argument lists of every call so far, in order. */
  calls(): string[][];
  /** Deletes the state folder. */
  dispose(): void;
}

/**
 * Creates an isolated fake-spicetify state folder.
 *
 * @example
 * const fake = createFakeSpicetify();
 * fake.script({ apply: { exit: 1, stderr: 'error: Spotify version not supported' } });
 * // …spawn FAKE_SPICETIFY_BIN with { env: { ...process.env, ...fake.env } }…
 * expect(fake.calls()).toEqual([['apply']]);
 * fake.dispose();
 */
export function createFakeSpicetify(): FakeSpicetify {
  const stateDir = mkdtempSync(join(tmpdir(), 'theme-studio-fake-spicetify-'));
  const callsFile = join(stateDir, 'calls.jsonl');
  return {
    stateDir,
    env: { FAKE_SPICETIFY_STATE_DIR: stateDir },
    script(commands) {
      writeFileSync(join(stateDir, 'scenario.json'), JSON.stringify({ commands }));
    },
    calls() {
      if (!existsSync(callsFile)) return [];
      return readFileSync(callsFile, 'utf8')
        .split('\n')
        .filter((line) => line.length > 0)
        .map((line) => (JSON.parse(line) as { args: string[] }).args);
    },
    dispose() {
      rmSync(stateDir, { recursive: true, force: true });
    },
  };
}
