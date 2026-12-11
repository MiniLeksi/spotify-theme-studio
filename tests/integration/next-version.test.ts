// The release version rule (ADR-0020): which commits make a release, and how big. Pure, no git involved.
import { describe, expect, it } from 'vitest';
import { bumpFor, newestVersion, nextVersion, releaseNotes } from '../../scripts/next-version';

describe('bumpFor: how big one commit is', () => {
  it.each([
    ['feat(ui): add a thing', 'minor'],
    ['feat: add a thing', 'minor'],
    ['fix(engine): repair a thing', 'patch'],
    ['perf(ui): faster preview', 'patch'],
    ['feat(ui)!: replace the screen', 'major'],
    ['docs(adr): words', 'none'],
    ['chore(build): tidy', 'none'],
    ['test(ui): more tests', 'none'],
    ['refactor(engine): move code', 'none'],
    ['build(tauri): bump', 'none'],
    ['Merge pull request #2 from someone/patch-1', 'none'],
    ['Update README.md', 'none'],
  ])('%s is %s', (subject, bump) => {
    expect(bumpFor(subject)).toBe(bump);
  });

  it('a BREAKING CHANGE line in the body makes it major, whatever the type', () => {
    expect(bumpFor('fix(store): rename\n\nBREAKING CHANGE: the file moved')).toBe('major');
  });

  it('only looks at the start of the subject, so a word inside it does not count', () => {
    expect(bumpFor('docs(adr): explain why a feat commit makes a release')).toBe('none');
    expect(bumpFor('chore: fix typo')).toBe('none');
  });
});

describe('newestVersion', () => {
  it('picks the highest number, not the last one or the longest text', () => {
    expect(newestVersion(['v0.9.0', 'v0.10.0', 'v0.2.5', 'latest', 'v1'])).toEqual([0, 10, 0]);
  });
  it('is 0.0.0 with no release tag', () => {
    expect(newestVersion([])).toEqual([0, 0, 0]);
    expect(newestVersion(['nightly', 'v1.2'])).toEqual([0, 0, 0]);
  });
});

describe('nextVersion', () => {
  const tags = ['v0.3.0', 'v0.5.2'];
  it('a feature raises the middle number and resets the last', () => {
    expect(nextVersion(tags, ['feat(ui): a', 'fix: b'])).toBe('0.6.0');
  });
  it('only fixes raise the last number', () => {
    expect(nextVersion(tags, ['fix(ui): a', 'docs: b', 'perf: c'])).toBe('0.5.3');
  });
  it('a breaking change raises the first number', () => {
    expect(nextVersion(tags, ['fix: a', 'feat(engine)!: b', 'feat: c'])).toBe('1.0.0');
  });
  it('documentation, tests and chores alone make no release', () => {
    expect(nextVersion(tags, ['docs(handoff): x', 'test(ui): y', 'chore: z', 'refactor: w'])).toBeNull();
  });
  it('no commits, no release', () => {
    expect(nextVersion(tags, [])).toBeNull();
  });
  it('with no tag yet the first feature makes 0.1.0', () => {
    expect(nextVersion([], ['feat: first'])).toBe('0.1.0');
  });
});

describe('releaseNotes', () => {
  it('lists what is new and what is fixed in plain words, and leaves chores out', () => {
    const notes = releaseNotes([
      'feat(ui): show the chosen icons in the Spotify look-alike',
      'fix(ui): make every left panel fit without sideways scrolling\n\nBody text here',
      'docs(handoff): update',
    ]);
    expect(notes).toBe(
      [
        '## New',
        '- Show the chosen icons in the Spotify look-alike',
        '',
        '## Fixed',
        '- Make every left panel fit without sideways scrolling',
        '',
      ].join('\n'),
    );
  });
});
