// System test (I-002 U-05): the real built app's commands, called through its own IPC bridge, against the fake spicetify
// and the throwaway data folder that wdio.conf.ts gives it. Proves the commands are registered, take the arguments the
// TypeScript adapters send (src/adapters/tauri.ts), and do the right thing on disk and to Spicetify.
import { browser, expect } from '@wdio/globals';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const tmp = fileURLToPath(new URL('../.tmp/system/', import.meta.url));
const themeDir = `${tmp}data\\spicetify\\Themes\\ThemeStudio`;
const fakeState = `${tmp}fake-spicetify`;

type Outcome = { ok: true; value: unknown } | { ok: false; error: unknown };

/**
 * Calls one Rust command inside the app window, exactly as `invoke` from @tauri-apps/api does.
 * Inside the page a failure is carried as `failure`, not `error`: WebDriver marks its own failed answers with an
 * `error` field, so a returned object with that key is taken for a driver error (observed 2026-12-11).
 */
async function command(name: string, args?: Record<string, unknown>): Promise<Outcome> {
  const answer = await browser.execute(
    async (n: string, a: Record<string, unknown> | undefined) => {
      const bridge = (window as unknown as { __TAURI_INTERNALS__: { invoke(c: string, a?: object): Promise<unknown> } })
        .__TAURI_INTERNALS__;
      try {
        return { ok: true as const, value: await bridge.invoke(n, a) };
      } catch (failure) {
        // A command's own failure is a plain {kind, detail} object. A JavaScript error (the bridge itself missing or
        // broken) would cross WebDriver as an empty {}, hiding the cause (seen 2026-12-11), so it travels as text.
        if (failure instanceof Error) {
          return {
            ok: false as const,
            failure: `${failure.name}: ${failure.message} (page ${document.readyState} at ${location.href})`,
          };
        }
        return { ok: false as const, failure };
      }
    },
    name,
    args,
  );
  return answer.ok ? answer : { ok: false, error: answer.failure };
}

/**
 * The fake's recorded calls (one JSON line each), newest last, without version checks: the screen asks for the
 * version (`-v`) whenever it opens (I-002 U-06), at a moment this file does not control.
 */
function fakeCalls(): string[][] {
  const file = `${fakeState}\\calls.jsonl`;
  if (!existsSync(file)) return [];
  return readFileSync(file, 'utf8')
    .split('\n')
    .filter((line) => line.length > 0)
    .map((line) => (JSON.parse(line) as { args: string[] }).args)
    .filter((args) => !(args.length === 1 && args[0] === '-v'));
}

describe('applying a design through the built app', () => {
  beforeEach(() => {
    rmSync(`${fakeState}\\calls.jsonl`, { force: true });
    rmSync(`${fakeState}\\scenario.json`, { force: true });
  });

  it('writes color.ini and user.css into the data folder, then has spicetify select the design and apply', async () => {
    const id = 'system-test-0001';
    expect(await command('write_theme_files', { id, colorIni: `[${id}]\n`, userCss: 'body {}\n' })).toEqual({
      ok: true,
      value: null,
    });
    expect(await command('spicetify_apply', { id })).toEqual({ ok: true, value: null });
    expect(readFileSync(`${themeDir}\\color.ini`, 'utf8')).toBe(`[${id}]\n`);
    expect(readFileSync(`${themeDir}\\user.css`, 'utf8')).toBe('body {}\n');
    expect(fakeCalls()).toEqual([['config', 'current_theme', 'ThemeStudio', 'color_scheme', id], ['apply']]);
  });

  it('reports a failed apply to the page as { kind, detail }', async () => {
    writeFileSync(
      `${fakeState}\\scenario.json`,
      JSON.stringify({ commands: { apply: { exit: 1, stderr: 'error: Spotify version not supported' } } }),
    );
    expect(await command('spicetify_apply', { id: 'system-test-0001' })).toEqual({
      ok: false,
      error: {
        kind: 'apply-failed',
        detail: 'spicetify apply failed (exit code 1): error: Spotify version not supported',
      },
    });
  });

  it('remembers the last finished apply, and a failed apply does not overwrite it', async () => {
    rmSync(`${tmp}data\\ThemeStudio\\last-apply.json`, { force: true });
    expect(await command('read_last_apply')).toEqual({ ok: true, value: null });
    expect((await command('spicetify_apply', { id: 'system-test-0003' })).ok).toBe(true);
    expect(await command('read_last_apply')).toEqual({
      ok: true,
      value: { id: 'system-test-0003', spotifyVersion: '1.3.13.2972.g6a2b09af', appliedAt: expect.any(Number) },
    });
    writeFileSync(`${fakeState}\\scenario.json`, JSON.stringify({ commands: { apply: { exit: 1, stderr: 'boom' } } }));
    expect((await command('spicetify_apply', { id: 'system-test-0004' })).ok).toBe(false);
    expect(await command('read_last_apply')).toMatchObject({ ok: true, value: { id: 'system-test-0003' } });
  });

  it('restores through spicetify', async () => {
    expect(await command('spicetify_restore')).toEqual({ ok: true, value: null });
    expect(fakeCalls()).toEqual([['restore']]);
  });

  it("sees the fake spicetify's version and the pretend desktop Spotify in the data folder", async () => {
    expect(await command('detect_environment')).toEqual({
      ok: true,
      value: { spotify: 'desktop', spotifyVersion: '1.3.13.2972.g6a2b09af', spicetifyVersion: '2.46.7' },
    });
  });

  it('saves, lists and deletes designs in the data folder', async () => {
    expect((await command('save_theme', { id: 'system-test-0002', json: '{"name":"S"}' })).ok).toBe(true);
    expect(existsSync(`${tmp}data\\ThemeStudio\\themes\\system-test-0002.json`)).toBe(true);
    expect(await command('list_themes')).toEqual({
      ok: true,
      value: [{ id: 'system-test-0002', json: '{"name":"S"}' }],
    });
    expect((await command('delete_theme', { id: 'system-test-0002' })).ok).toBe(true);
    expect(await command('list_themes')).toEqual({ ok: true, value: [] });
  });

  it('puts the 20 starter fonts in the data folder at start and reads one back as a data URI', async () => {
    const font = await command('read_asset', { path: 'assets/fonts/inter.woff2' });
    expect(font.ok).toBe(true);
    expect(font.ok && String(font.value)).toMatch(/^data:font\/woff2;base64,d09GMg/);
    expect(existsSync(`${tmp}data\\ThemeStudio\\assets\\fonts\\bebas-neue.woff2`)).toBe(true);
  });

  it('refuses to read anything outside assets/ and images/', async () => {
    for (const path of ['../ThemeStudio/themes/x.json', 'C:/Windows/win.ini', 'assets/../themes/x.json']) {
      const answer = await command('read_asset', { path });
      expect(answer.ok).toBe(false);
      expect(!answer.ok && (answer.error as { kind: string }).kind).toBe('refused');
    }
  });

  it('saves an icon picture, reads it back, and refuses pictures that are not what they say', async () => {
    const svg = Buffer.from('<svg viewBox="0 0 24 24"><path d="M0 0h24v24H0z"/></svg>').toString('base64');
    const saved = await command('save_icon_file', { base64: svg, kind: 'svg' });
    expect(saved).toEqual({ ok: true, value: expect.stringMatching(/^assets\/icons\/[0-9a-f]{64}\.svg$/) });
    const path = saved.ok ? String(saved.value) : '';
    expect(existsSync(`${tmp}data\\ThemeStudio\\${path.replaceAll('/', '\\')}`)).toBe(true);
    expect(await command('read_asset', { path })).toEqual({
      ok: true,
      value: `data:image/svg+xml;base64,${svg}`,
    });
    const script = Buffer.from('<svg><script>x()</script></svg>').toString('base64');
    for (const [base64, kind] of [
      [script, 'svg'],
      [svg, 'png'],
      [svg, 'exe'],
    ]) {
      const answer = await command('save_icon_file', { base64, kind });
      expect(answer.ok).toBe(false);
      expect(!answer.ok && (answer.error as { kind: string }).kind).toBe('refused');
    }
  });

  it('refuses an icon search or icon name that could change the web address, before touching the internet', async () => {
    const search = await command('search_icons', { query: 'a&b=c' });
    expect(search).toEqual({
      ok: false,
      error: { kind: 'refused', detail: expect.stringContaining('not something to search') },
    });
    const one = await command('fetch_icon_svg', { id: 'mdi:../x' });
    expect(one).toEqual({ ok: false, error: { kind: 'refused', detail: expect.stringContaining('not an icon name') } });
  });

  it("makes Morphfy JS Atelier's own Spotify shortcuts with a custom icon, removes them again, and never touches Spotify.exe", async () => {
    const png = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
    const exe = `${tmp}data\\Spotify\\Spotify.exe`;
    const before = createHash('sha256').update(readFileSync(exe)).digest('hex');
    const own = `${tmp}data\\Desktop\\Spotify.lnk`;
    mkdirSync(`${tmp}data\\Desktop`, { recursive: true });
    writeFileSync(own, "the owner's own shortcut");

    expect(await command('shortcut_icon_active')).toEqual({ ok: true, value: false });
    expect(await command('set_shortcut_icon', { pngBase64: png })).toEqual({ ok: true, value: null });
    expect(await command('shortcut_icon_active')).toEqual({ ok: true, value: true });
    for (const folder of ['Desktop', 'StartMenu']) {
      const link = `${tmp}data\\${folder}\\Spotify (Morphfy JS Atelier).lnk`;
      expect(existsSync(link)).toBe(true);
      // Ask Windows what the shortcut points at and wears.
      const said = execFileSync(
        'powershell.exe',
        [
          '-NoProfile',
          '-Command',
          '$s=(New-Object -ComObject WScript.Shell).CreateShortcut($env:TS_LINK); "$($s.TargetPath)|$($s.IconLocation)"',
        ],
        { env: { ...process.env, TS_LINK: link }, encoding: 'utf8' },
      ).trim();
      expect(said).toContain(exe);
      expect(said).toMatch(/spotify-[0-9a-f]{16}\.ico/);
    }
    const icons = readdirSync(`${tmp}data\\ThemeStudio\\shortcut`);
    expect(icons).toHaveLength(1);
    const ico = readFileSync(`${tmp}data\\ThemeStudio\\shortcut\\${icons[0] ?? ''}`);
    expect([...ico.subarray(0, 6)]).toEqual([0, 0, 1, 0, 1, 0]);

    expect(await command('reset_shortcut_icon')).toEqual({ ok: true, value: null });
    expect(await command('shortcut_icon_active')).toEqual({ ok: true, value: false });
    expect(existsSync(`${tmp}data\\Desktop\\Spotify (Morphfy JS Atelier).lnk`)).toBe(false);
    expect(readFileSync(own, 'utf8')).toBe("the owner's own shortcut");
    expect(createHash('sha256').update(readFileSync(exe)).digest('hex')).toBe(before);
    rmSync(own, { force: true });
  });

  it('lists the fonts Windows has installed', async () => {
    const answer = await command('list_windows_fonts');
    expect(answer.ok && (answer.value as string[])).toContain('Segoe UI');
  });

  it('refuses a Google font name that could carry code, before touching the internet', async () => {
    const answer = await command('download_google_font', { family: 'Evil"; } body {', weights: [400] });
    expect(answer).toEqual({
      ok: false,
      error: { kind: 'refused', detail: expect.stringContaining('not a font name') },
    });
  });

  it('refuses a design id that could escape its folder', async () => {
    expect(await command('save_theme', { id: '..\\evil-0000', json: '{}' })).toEqual({
      ok: false,
      error: { kind: 'unknown', detail: '"..\\evil-0000" is not a valid design id.' },
    });
  });
});
