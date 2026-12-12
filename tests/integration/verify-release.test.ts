// The release checker (I-012 U-02): the installer, its signature and latest.json must agree before anyone's app is told to update.
// Signatures here come from a throwaway key made in the test, in the exact minisign format Tauri's updater reads. The one fixture from
// a real release (v0.4.1) proves that the key built into the app is the key that really signed it.
import { createHash, createPublicKey, generateKeyPairSync, sign } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { checkRelease, installerName, keyIdOf, parseLatestJson, verifySignature } from '../../scripts/verify-release';

const b64 = (b: Uint8Array | string) => Buffer.from(b).toString('base64');

/** A key pair plus a signer, in minisign's text format (prehashed "ED" signatures like Tauri's). */
function makeSigner(keyId = Buffer.from('0102030405060708', 'hex')) {
  const { publicKey, privateKey } = generateKeyPairSync('ed25519');
  const raw = Buffer.from(publicKey.export({ format: 'jwk' }).x as string, 'base64url');
  const pubText = `untrusted comment: minisign public key\n${b64(Buffer.concat([Buffer.from('Ed'), keyId, raw]))}\n`;
  return {
    pubkey: b64(pubText),
    signFile(bytes: Uint8Array, comment = 'timestamp:1\tfile:x.exe\tversion:1.2.3') {
      const digest = createHash('blake2b512').update(bytes).digest();
      const sig = sign(null, digest, privateKey);
      const global = sign(null, Buffer.concat([sig, Buffer.from(comment)]), privateKey);
      const text =
        `untrusted comment: signature from tauri secret key\n${b64(Buffer.concat([Buffer.from('ED'), keyId, sig]))}\n` +
        `trusted comment: ${comment}\n${b64(global)}\n`;
      return b64(text);
    },
  };
}

const INSTALLER = Buffer.from('pretend this is the installer');

describe('verifySignature', () => {
  it('accepts a file signed by the matching key', () => {
    const k = makeSigner();
    expect(verifySignature(k.pubkey, k.signFile(INSTALLER), INSTALLER)).toBe(true);
  });

  it('refuses a file that changed after signing', () => {
    const k = makeSigner();
    const sig = k.signFile(INSTALLER);
    expect(verifySignature(k.pubkey, sig, Buffer.from('pretend this is a different installer'))).toBe(false);
  });

  it('refuses a signature made by another key, even with the same key id', () => {
    const mine = makeSigner();
    const other = makeSigner();
    expect(verifySignature(mine.pubkey, other.signFile(INSTALLER), INSTALLER)).toBe(false);
  });

  it('refuses a signature whose trusted comment (the version stamp) was edited', () => {
    const k = makeSigner();
    const edited = Buffer.from(k.signFile(INSTALLER), 'base64').toString().replace('version:1.2.3', 'version:9.9.9');
    expect(verifySignature(k.pubkey, b64(edited), INSTALLER)).toBe(false);
  });

  it('says false, not a crash, for text that is not a signature', () => {
    const k = makeSigner();
    expect(verifySignature(k.pubkey, b64('nonsense'), INSTALLER)).toBe(false);
    expect(verifySignature('not base64 !!', k.signFile(INSTALLER), INSTALLER)).toBe(false);
  });
});

describe('checkRelease: the files of one release agree with each other', () => {
  const version = '1.2.3';
  const k = makeSigner();
  const sig = k.signFile(INSTALLER);
  const name = installerName(version);
  const good = () => ({
    version,
    pubkey: k.pubkey,
    assets: [name, `${name}.sig`, 'latest.json'],
    installer: INSTALLER,
    sig,
    latestJson: JSON.stringify({
      version,
      notes: 'x',
      platforms: {
        'windows-x86_64': { url: `https://example.test/${name}`, signature: sig },
        'windows-x86_64-nsis': { url: `https://example.test/${name}`, signature: sig },
      },
    }),
  });

  it('names the installer the way the README and the update file expect', () => {
    expect(name).toBe('Morphfy.JS.Atelier_1.2.3_x64-setup.exe');
  });

  it('finds nothing wrong with a complete release', () => {
    expect(checkRelease(good())).toEqual([]);
  });

  it.each([
    ['the installer', (r: ReturnType<typeof good>) => (r.assets = r.assets.filter((a) => !a.endsWith('setup.exe')))],
    ['the signature', (r: ReturnType<typeof good>) => (r.assets = r.assets.filter((a) => !a.endsWith('.sig')))],
    ['latest.json', (r: ReturnType<typeof good>) => (r.assets = r.assets.filter((a) => a !== 'latest.json'))],
  ])('reports a missing %s', (what, mutate) => {
    const r = good();
    mutate(r);
    const problems = checkRelease(r);
    expect(problems.length).toBeGreaterThan(0);
    expect(problems.join('\n').toLowerCase()).toContain(what.toLowerCase());
  });

  it('reports an update file that announces a different version', () => {
    const r = good();
    r.latestJson = r.latestJson.replace('"version":"1.2.3"', '"version":"1.2.2"');
    expect(checkRelease(r).join('\n')).toMatch(/version/i);
  });

  it('reports an update file without the Windows installer entry the app asks for', () => {
    const r = good();
    const j = JSON.parse(r.latestJson) as { platforms: Record<string, unknown> };
    delete j.platforms['windows-x86_64-nsis'];
    delete j.platforms['windows-x86_64'];
    r.latestJson = JSON.stringify(j);
    expect(checkRelease(r).join('\n')).toMatch(/windows-x86_64/);
  });

  it('reports an update file whose signature is not the installer signature', () => {
    const r = good();
    r.latestJson = r.latestJson.replaceAll(sig, k.signFile(Buffer.from('another file')));
    expect(checkRelease(r).join('\n')).toMatch(/signature/i);
  });

  it('reports an installer that does not match its signature', () => {
    const r = good();
    r.installer = Buffer.from('tampered');
    expect(checkRelease(r).join('\n')).toMatch(/signature/i);
  });

  it('reports an update file that points nowhere', () => {
    const r = good();
    r.latestJson = r.latestJson.replaceAll(`https://example.test/${name}`, '');
    expect(checkRelease(r).join('\n')).toMatch(/url/i);
  });

  it('reports an update file that is not JSON instead of crashing', () => {
    const r = good();
    r.latestJson = '<html>not found</html>';
    expect(checkRelease(r).join('\n')).toMatch(/latest\.json/);
  });
});

describe('the real release, v0.4.1 (fixture: the .sig and latest.json that GitHub served)', () => {
  const conf = JSON.parse(readFileSync('src-tauri/tauri.conf.json', 'utf8')) as {
    plugins: { updater: { pubkey: string } };
  };
  const realSig = readFileSync('tests/fixtures/release/Theme.Studio_0.4.1_x64-setup.exe.sig', 'utf8').trim();

  it('was signed by the key that is built into the app (a new key would cut every installed app off from updates)', () => {
    expect(keyIdOf(realSig)).toBe(keyIdOf(conf.plugins.updater.pubkey, 'public'));
  });

  it('has an update file with the signature and a download address for the Windows installer', () => {
    const j = parseLatestJson(readFileSync('tests/fixtures/release/latest.json', 'utf8'));
    expect(j.version).toBe('0.4.1');
    expect(j.platforms['windows-x86_64-nsis']?.signature).toBe(realSig);
    expect(j.platforms['windows-x86_64-nsis']?.url).toMatch(/^https:\/\//);
  });
});

it('the public key bytes are what Node needs to verify (guards the DER prefix used by the checker)', () => {
  const k = makeSigner();
  const raw = Buffer.from(Buffer.from(k.pubkey, 'base64').toString().split('\n')[1] as string, 'base64').subarray(10);
  expect(raw.length).toBe(32);
  expect(() =>
    createPublicKey({
      key: Buffer.concat([Buffer.from('302a300506032b6570032100', 'hex'), raw]),
      format: 'der',
      type: 'spki',
    }),
  ).not.toThrow();
});
