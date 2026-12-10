// Keeps docs/reference/engine-api.md in step with the code: every file of src/engine and src/adapters has a section,
// and each section lists exactly the names that file exports. Phase B may add exports, but must document them;
// a rename or removal shows up here first (ADR-0011: the engine's public API is frozen without the owner's OK).
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const root = new URL('../../', import.meta.url);
const doc = readFileSync(new URL('docs/reference/engine-api.md', root), 'utf8');

/** Source files whose exports are public: not tests, not test kits, not type stubs. */
function publicFiles(folder: string): string[] {
  return readdirSync(new URL(folder, root))
    .filter((name) => name.endsWith('.ts') && !/\.(test|testkit|d)\.ts$/.test(name))
    .map((name) => `${folder}${name}`)
    .sort();
}

/** Names declared with `export` at the start of a line (re-exports like `export type { … } from` are not new names). */
function exportsOf(file: string): string[] {
  const source = readFileSync(new URL(file, root), 'utf8');
  return [...source.matchAll(/^export (?:const|function|interface|type|class|enum) (\w+)/gm)].map((m) => m[1] ?? '');
}

/** The doc's sections: "### `src/…`" headings, each with the first-column names of its table rows. */
function documented(): Map<string, string[]> {
  const sections = new Map<string, string[]>();
  let current: string[] | undefined;
  for (const line of doc.split(/\r?\n/)) {
    const heading = /^### `(src\/[^`]+)`/.exec(line);
    if (heading?.[1]) sections.set(heading[1], (current = []));
    else if (line.startsWith('## ')) current = undefined;
    else {
      const row = /^\| `(\w+)` \|/.exec(line);
      if (row?.[1] && current) current.push(row[1]);
    }
  }
  return sections;
}

const files = [...publicFiles('src/engine/'), ...publicFiles('src/adapters/')];
const sections = documented();

describe('docs/reference/engine-api.md', () => {
  it('has one section per public engine and adapter file, and no others', () => {
    expect([...sections.keys()].sort()).toEqual([...files].sort());
  });

  it.each(files)('%s: lists exactly the exported names, in source order', (file) => {
    expect(sections.get(file)).toEqual(exportsOf(file));
  });
});
