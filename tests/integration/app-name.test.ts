// Integration: everywhere the owner can read the app's name must say the same one. If one drifts, they see two different
// names, the installer and the release check disagree about the file name, or the system test looks for the wrong title.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { installerName } from '../../scripts/verify-release';
import tauriConfig from '../../src-tauri/tauri.conf.json';
import { APP_TITLE } from '../../src/ui/messages';

const read = (path: string) => readFileSync(join(process.cwd(), path), 'utf8');

/** Every file under `path` (or `path` itself). */
const files = (path: string): string[] =>
  statSync(path).isDirectory() ? readdirSync(path).flatMap((name) => files(join(path, name))) : [path];

describe('app name', () => {
  it('is the name the owner picked', () => {
    expect(APP_TITLE).toBe('Morphfy JS Atelier');
  });

  it('is the same in the window, the page, the installer, the Spotify button and the release check', () => {
    expect(tauriConfig.app.windows[0]?.title).toBe(APP_TITLE);
    expect(tauriConfig.productName).toBe(APP_TITLE);
    expect(read('index.html')).toContain(`<title>${APP_TITLE}</title>`);
    expect(read('src-tauri/resources/theme-studio-button.js')).toContain(`new Spicetify.Topbar.Button('${APP_TITLE}'`);
    // GitHub turns the spaces of an uploaded file's name into dots.
    expect(installerName('1.2.3')).toBe(`${APP_TITLE.replaceAll(' ', '.')}_1.2.3_x64-setup.exe`);
  });

  it('has no old name left in anything the app shows or builds', () => {
    const left = ['src', 'src-tauri/src', 'src-tauri/resources', 'src-tauri/tauri.conf.json', 'index.html']
      .flatMap(files)
      .flatMap((file) =>
        readFileSync(file, 'utf8')
          .split('\n')
          .filter((line) => line.includes('Theme Studio') && !line.includes('OLD_SHORTCUT_NAME'))
          .map((line) => `${file}: ${line.trim()}`),
      );
    expect(left).toEqual([]);
  });

  it('keeps the saved designs, settings and updates working: their hidden names do not change', () => {
    expect(tauriConfig.identifier).toBe('io.github.minileksi.themestudio');
    expect(read('src-tauri/src/places.rs')).toContain('"ThemeStudio"');
  });
});
