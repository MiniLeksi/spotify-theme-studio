// Decides the next release version from the commit subjects since the last release tag (ADR-0020). Pure functions plus a small
// command-line entry used by .github/workflows/release.yml (Node runs the .ts file directly). Nothing here touches the network.
//
//   node scripts/next-version.ts            -> prints  release=true|false  and  version=X.Y.Z  (GitHub Actions output lines)
//   node scripts/next-version.ts --notes    -> prints the release notes (plain Markdown) for the same commits
import { execFileSync } from 'node:child_process';

/** The newest `vX.Y.Z` of `tags` as `[major, minor, patch]`, or `[0, 0, 0]` when there is none. */
export function newestVersion(tags: readonly string[]): [number, number, number] {
  const versions = tags.flatMap((tag): [number, number, number][] => {
    const m = /^v(\d+)\.(\d+)\.(\d+)$/.exec(tag.trim());
    return m ? [[Number(m[1]), Number(m[2]), Number(m[3])]] : [];
  });
  versions.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]);
  return versions.at(-1) ?? [0, 0, 0];
}

/** How big a change one commit is: 'major', 'minor', 'patch' or 'none'. `message` is the whole message (subject, blank line, body). */
export type Bump = 'major' | 'minor' | 'patch' | 'none';
export function bumpFor(message: string): Bump {
  const subject = message.split('\n', 1)[0] ?? '';
  const header = /^([a-z]+)(\([^)]*\))?(!)?:/.exec(subject);
  if (header?.[3] === '!' || /^BREAKING[ -]CHANGE:/m.test(message)) return 'major';
  if (header?.[1] === 'feat') return 'minor';
  if (header?.[1] === 'fix' || header?.[1] === 'perf') return 'patch';
  return 'none';
}

const RANK: Record<Bump, number> = { none: 0, patch: 1, minor: 2, major: 3 };

/**
 * The next version, or `null` when none of the commits is worth a release.
 *
 * @example
 * nextVersion(['v0.5.0'], ['feat(ui): add a thing', 'docs: words']); // '0.6.0'
 */
export function nextVersion(tags: readonly string[], messages: readonly string[]): string | null {
  const [major, minor, patch] = newestVersion(tags);
  const biggest = messages.map(bumpFor).reduce<Bump>((a, b) => (RANK[b] > RANK[a] ? b : a), 'none');
  if (biggest === 'major') return `${String(major + 1)}.0.0`;
  if (biggest === 'minor') return `${String(major)}.${String(minor + 1)}.0`;
  if (biggest === 'patch') return `${String(major)}.${String(minor)}.${String(patch + 1)}`;
  return null;
}

/** Release notes: what is new (feat) and what is fixed (fix, perf), one plain line each, from the commit subjects. */
export function releaseNotes(messages: readonly string[]): string {
  const line = (message: string) => {
    const subject = message.split('\n', 1)[0] ?? '';
    return `- ${subject.replace(/^[a-z]+(\([^)]*\))?!?:\s*/, '').replace(/^./, (c) => c.toUpperCase())}`;
  };
  const news = messages.filter((m) => bumpFor(m) === 'minor' || bumpFor(m) === 'major').map(line);
  const fixes = messages.filter((m) => bumpFor(m) === 'patch').map(line);
  return [
    ...(news.length > 0 ? ['## New', ...news, ''] : []),
    ...(fixes.length > 0 ? ['## Fixed', ...fixes, ''] : []),
  ].join('\n');
}

function git(...args: string[]): string {
  return execFileSync('git', args, { encoding: 'utf8' }).trim();
}

/** Commit messages after the newest release tag (or all of them when there is no tag), oldest first. */
function commitsSinceLastTag(): { tags: string[]; messages: string[] } {
  const tags = git('tag', '--list', 'v*').split('\n').filter(Boolean);
  const [major, minor, patch] = newestVersion(tags);
  const latest = tags.includes(`v${String(major)}.${String(minor)}.${String(patch)}`)
    ? `v${String(major)}.${String(minor)}.${String(patch)}`
    : undefined;
  const range = latest ? [`${latest}..HEAD`] : ['HEAD'];
  const raw = git('log', '--format=%B%x00', ...range);
  return {
    tags,
    messages: raw
      .split('\0')
      .map((m) => m.trim())
      .filter(Boolean)
      .reverse(),
  };
}

if (process.argv[1]?.endsWith('next-version.ts')) {
  const { tags, messages } = commitsSinceLastTag();
  if (process.argv.includes('--notes')) {
    console.log(releaseNotes(messages));
  } else {
    const version = nextVersion(tags, messages);
    console.log(`release=${version === null ? 'false' : 'true'}`);
    console.log(`version=${version ?? ''}`);
  }
}
