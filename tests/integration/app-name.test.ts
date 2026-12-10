// Integration: the UI, the HTML page and the desktop window config must all use the same app name.
// If one of them drifts, the owner sees two different names (or the system test looks for the wrong title).
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import tauriConfig from '../../src-tauri/tauri.conf.json';
import { APP_TITLE } from '../../src/ui/messages';

describe('app name', () => {
  it('is the same in the UI, the window config and index.html', () => {
    expect(tauriConfig.app.windows[0]?.title).toBe(APP_TITLE);
    const html = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');
    expect(html).toContain(`<title>${APP_TITLE}</title>`);
  });
});
