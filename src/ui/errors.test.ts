// Plain-language errors (I-005 U-03): the owner never sees technical detail. Behavioural tests for each screen's failure
// live beside the screens (App.test.tsx apply and environment, App.designs.test.tsx save, App.fonts.test.tsx search and
// asset, App.photo.test.tsx picture save, App.restore.test.tsx restore); this file guards the rule for ALL screens at once.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { APP_ERROR_KINDS } from '../adapters/types';
import { ERROR_MESSAGES } from './messages';

const here = new URL('.', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');

function sources(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return sources(path);
    return /\.tsx?$/.test(entry.name) && !/\.test\.tsx?$/.test(entry.name) ? [path] : [];
  });
}

describe('plain-language errors', () => {
  it('no screen ever reads an error’s technical detail', () => {
    const files = sources(decodeURIComponent(here));
    expect(files.length).toBeGreaterThan(10);
    const offenders = files.filter((file) =>
      /\b(error|err|failure|result\.error|\w+\.error)\.detail\b/.test(readFileSync(file, 'utf8')),
    );
    expect(offenders).toEqual([]);
  });

  it('every failure message and next step is free of jargon, codes and stack traces', () => {
    const jargon =
      /exit code|stack|trace|exception|undefined|null|\bos error\b|errno|0x[0-9a-f]+|\bat \S+\.(ts|js|rs)/i;
    for (const kind of APP_ERROR_KINDS) {
      const { message, action } = ERROR_MESSAGES[kind];
      expect(`${message} ${action}`, kind).not.toMatch(jargon);
      expect(message.length, kind).toBeGreaterThan(10);
      expect(action.length, kind).toBeGreaterThan(10);
    }
  });
});
