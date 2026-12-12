// Checks that one published release is something every installed app can update from (I-012 U-02, ADR-0020): the installer, its
// minisign signature and latest.json must all be there and agree, and the signature must verify against the public key that is
// built into the app. A release that fails this must never be left "latest". Pure functions plus a small command-line entry.
//
//   node scripts/verify-release.ts v0.4.1        -> downloads that release with `gh`, checks it, exits 1 and lists what is wrong
import { execFileSync } from 'node:child_process';
import { createHash, createPublicKey, verify } from 'node:crypto';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

/** The installer's file name for `version`, as tauri-action names it. Example: `installerName('1.2.3')` is `Morphfy.JS.Atelier_1.2.3_x64-setup.exe`. */
export function installerName(version: string): string {
  return `Morphfy.JS.Atelier_${version}_x64-setup.exe`;
}

const text = (b64: string): string => Buffer.from(b64.trim(), 'base64').toString('utf8');
// An Ed25519 public key as DER: this fixed prefix, then the 32 raw key bytes. Node cannot import the raw bytes directly.
const SPKI_PREFIX = Buffer.from('302a300506032b6570032100', 'hex');

interface Minisign {
  /** `Ed` (the file itself is signed) or `ED` (the file's BLAKE2b-512 hash is signed; Tauri uses this). */
  algorithm: string;
  keyId: string;
  /** Public keys: the 32 key bytes. Signatures: the 64 signature bytes. */
  bytes: Buffer;
  /** Signatures only: the comment that is covered by the second signature, and that signature. */
  trustedComment?: string;
  globalSignature?: Buffer;
}

/** Reads minisign text (base64-wrapped as Tauri stores it). Returns null when it is not one. */
function parseMinisign(b64: string, kind: 'public' | 'signature'): Minisign | null {
  const lines = text(b64).split(/\r?\n/);
  const body = Buffer.from(lines[1] ?? '', 'base64');
  const want = kind === 'public' ? 10 + 32 : 10 + 64;
  if (body.length !== want) return null;
  const parsed: Minisign = {
    algorithm: body.subarray(0, 2).toString('latin1'),
    keyId: body.subarray(2, 10).toString('hex'),
    bytes: body.subarray(10),
  };
  if (kind === 'signature') {
    const comment = /^trusted comment: (.*)$/.exec(lines[2] ?? '');
    const global = Buffer.from(lines[3] ?? '', 'base64');
    if (!comment || global.length !== 64) return null;
    parsed.trustedComment = comment[1] ?? '';
    parsed.globalSignature = global;
  }
  return parsed;
}

/** The key id (hex) inside a public key or a signature. Example: both of a matching pair give the same value. Null if unreadable. */
export function keyIdOf(b64: string, kind: 'public' | 'signature' = 'signature'): string | null {
  return parseMinisign(b64, kind)?.keyId ?? null;
}

/**
 * True only when `signatureB64` is a valid signature of `file` by the key in `pubkeyB64`, including the signed trusted comment.
 * Never throws: anything unreadable is simply "not valid".
 * Example: `verifySignature(conf.plugins.updater.pubkey, readFileSync('x.exe.sig', 'utf8'), readFileSync('x.exe'))`.
 */
export function verifySignature(pubkeyB64: string, signatureB64: string, file: Uint8Array): boolean {
  try {
    const pub = parseMinisign(pubkeyB64, 'public');
    const sig = parseMinisign(signatureB64, 'signature');
    if (!pub || !sig || pub.keyId !== sig.keyId) return false;
    const key = createPublicKey({ key: Buffer.concat([SPKI_PREFIX, pub.bytes]), format: 'der', type: 'spki' });
    const signed = sig.algorithm === 'ED' ? createHash('blake2b512').update(file).digest() : Buffer.from(file);
    if (sig.algorithm !== 'ED' && sig.algorithm !== 'Ed') return false;
    if (!verify(null, signed, key, sig.bytes)) return false;
    const covered = Buffer.concat([sig.bytes, Buffer.from(sig.trustedComment ?? '', 'utf8')]);
    return verify(null, covered, key, sig.globalSignature as Buffer);
  } catch {
    return false;
  }
}

interface LatestJson {
  version?: string;
  platforms: Record<string, { url?: string; signature?: string } | undefined>;
}

/** Parses latest.json; throws a plain error when it is not the shape the updater needs. */
export function parseLatestJson(raw: string): LatestJson {
  const j: unknown = JSON.parse(raw);
  if (typeof j !== 'object' || j === null || typeof (j as LatestJson).platforms !== 'object') {
    throw new Error('latest.json has no "platforms"');
  }
  return j as LatestJson;
}

export interface ReleaseFiles {
  /** The version the release claims, e.g. `0.4.1`. */
  version: string;
  /** The public key as it is in tauri.conf.json. */
  pubkey: string;
  /** Names of the files attached to the GitHub release. */
  assets: readonly string[];
  installer: Uint8Array;
  /** The text of the installer's `.sig` file. */
  sig: string;
  /** The text of latest.json. */
  latestJson: string;
}

/**
 * Everything wrong with a release, in plain words; an empty list means the app can update from it.
 * Example: `checkRelease({...}).length === 0` for a good release.
 */
export function checkRelease(r: ReleaseFiles): string[] {
  const problems: string[] = [];
  const name = installerName(r.version);
  if (!r.assets.includes(name)) problems.push(`the installer ${name} is missing from the release`);
  if (!r.assets.includes(`${name}.sig`)) problems.push(`the signature ${name}.sig is missing from the release`);
  if (!r.assets.includes('latest.json')) problems.push('latest.json is missing from the release');

  if (!verifySignature(r.pubkey, r.sig, r.installer)) {
    problems.push(
      'the installer does not match its signature, or the signature is not from the key built into the app',
    );
  }

  let json: LatestJson | null = null;
  try {
    json = parseLatestJson(r.latestJson);
  } catch (e) {
    problems.push(`latest.json is not readable: ${e instanceof Error ? e.message : String(e)}`);
  }
  if (json) {
    if (json.version !== r.version)
      problems.push(`latest.json announces version ${json.version ?? '(none)'}, not ${r.version}`);
    const entry = json.platforms['windows-x86_64-nsis'] ?? json.platforms['windows-x86_64'];
    if (!entry) {
      problems.push('latest.json has no windows-x86_64 entry, so no installed app would find an update');
    } else {
      if (!entry.url?.startsWith('https://')) problems.push('latest.json has no https download url for windows-x86_64');
      if (entry.signature?.trim() !== r.sig.trim())
        problems.push("latest.json's signature is not the installer's signature");
    }
  }
  return problems;
}

/** Downloads release `tag` with the GitHub CLI and checks it. Returns the problems found. */
function checkPublished(tag: string): string[] {
  const version = tag.replace(/^v/, '');
  const dir = mkdtempSync(join(tmpdir(), 'verify-release-'));
  const gh = (...args: string[]) => execFileSync('gh', args, { encoding: 'utf8' });
  const assets = gh('release', 'view', tag, '--json', 'assets', '--jq', '.assets[].name')
    .split(/\r?\n/)
    .filter(Boolean);
  gh('release', 'download', tag, '--dir', dir, '--clobber');
  const read = (file: string) => (assets.includes(file) ? readFileSync(join(dir, file)) : Buffer.alloc(0));
  const name = installerName(version);
  const conf = JSON.parse(readFileSync('src-tauri/tauri.conf.json', 'utf8')) as {
    plugins: { updater: { pubkey: string } };
  };
  return checkRelease({
    version,
    pubkey: conf.plugins.updater.pubkey,
    assets,
    installer: read(name),
    sig: read(`${name}.sig`).toString('utf8'),
    latestJson: read('latest.json').toString('utf8'),
  });
}

if (process.argv[1]?.endsWith('verify-release.ts')) {
  const tag = process.argv[2];
  if (!tag) {
    console.error('Usage: node scripts/verify-release.ts vX.Y.Z');
    process.exit(2);
  }
  const problems = checkPublished(tag);
  if (problems.length > 0) {
    for (const p of problems) console.error(`✖ ${p}`);
    process.exit(1);
  }
  console.log(`✔ ${tag}: installer, signature and latest.json are all there and agree`);
}
