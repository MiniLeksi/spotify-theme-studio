// The app's icon files are generated (see docs/reference/project-structure.md), and `tauri icon` run on its own would
// silently replace the simpler small drawing with a shrunken copy of the detailed one. These tests catch that.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const root = process.cwd();
const read = (...path: string[]) => readFileSync(join(root, ...path));

/** The pictures inside a Windows .ico file, in file order. */
function icoEntries(ico: Buffer): { size: number; data: Buffer }[] {
  return Array.from({ length: ico.readUInt16LE(4) }, (_, i) => {
    const at = 6 + i * 16;
    const length = ico.readUInt32LE(at + 8);
    const offset = ico.readUInt32LE(at + 12);
    return { size: ico.readUInt8(at) || 256, data: ico.subarray(offset, offset + length) };
  });
}

describe('the app icon', () => {
  const entries = icoEntries(read('src-tauri', 'icons', 'icon.ico'));

  it('holds every size Windows asks for, with 32 first because Tauri takes the first for the window', () => {
    expect(entries.map((e) => e.size)).toEqual([32, 16, 24, 48, 64, 128, 256]);
  });

  it('uses the simple drawing at 64 pixels and below, where dots would turn to fuzz', () => {
    for (const size of [16, 24, 32, 48, 64]) {
      const entry = entries.find((e) => e.size === size);
      expect(entry?.data.equals(read('assets', 'app-icon', `small-${String(size)}.png`)), `${String(size)}px`).toBe(
        true,
      );
    }
    expect(read('src-tauri', 'icons', '32x32.png').equals(read('assets', 'app-icon', 'small-32.png'))).toBe(true);
  });

  it('uses the detailed drawing above that', () => {
    expect(entries.find((e) => e.size === 128)?.data.equals(read('src-tauri', 'icons', '128x128.png'))).toBe(true);
    expect(entries.find((e) => e.size === 256)?.data.equals(read('src-tauri', 'icons', '128x128@2x.png'))).toBe(true);
  });

  it('regression: a changed icon is built into the app again, not taken from the last build', () => {
    expect(read('src-tauri', 'build.rs').toString()).toContain('cargo:rerun-if-changed=icons');
  });
});
