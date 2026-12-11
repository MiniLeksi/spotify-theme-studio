import { describe, expect, it } from 'vitest';
import type { SettingsStorage } from './appSettings';
import { oneColourDesign } from './design';
import { loadLastApplied, saveLastApplied } from './lastApplied';

function memory(initial?: string): SettingsStorage {
  let value = initial ?? null;
  return {
    getItem: () => value,
    setItem: (_k, v) => {
      value = v;
    },
  };
}
const design = oneColourDesign({ seed: '#8b5cf6', mode: 'dark' }, '2026-12-11T10:00:00.000Z');

describe('last applied design', () => {
  it('is remembered and read back whole', () => {
    const storage = memory();
    saveLastApplied(storage, design);
    expect(loadLastApplied(storage)).toEqual(design);
  });
  it('nothing saved, or damaged text, means no last design', () => {
    expect(loadLastApplied(memory())).toBeUndefined();
    expect(loadLastApplied(memory('{oops'))).toBeUndefined();
    expect(loadLastApplied(memory('{"schemaVersion":1}'))).toBeUndefined();
  });
  it('a storage that refuses never throws', () => {
    const broken: SettingsStorage = {
      getItem: () => {
        throw new Error('x');
      },
      setItem: () => {
        throw new Error('x');
      },
    };
    expect(() => {
      saveLastApplied(broken, design);
    }).not.toThrow();
    expect(loadLastApplied(broken)).toBeUndefined();
  });
});
