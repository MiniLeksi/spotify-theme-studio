// The options the app's window starts Windows' web engine with (src-tauri/tauri.conf.json). JSON holds no comments, so the
// reasons live here.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const config = JSON.parse(readFileSync(new URL('../../src-tauri/tauri.conf.json', import.meta.url), 'utf8')) as {
  app: { windows: { label: string; additionalBrowserArgs?: string }[] };
};
const args = config.app.windows.find((w) => w.label === 'main')?.additionalBrowserArgs ?? '';
const disabled = /--disable-features=(\S+)/.exec(args)?.[1]?.split(',') ?? [];

describe('the web engine options', () => {
  it('regression: the feature that broke the eyedropper in colour pickers stays off', () => {
    // WebView2 157/158: https://github.com/MicrosoftEdge/WebView2Feedback/issues/5810 and /5825. The behaviour itself is
    // tested in the built app (tests/system/eyedropper.spec.ts).
    expect(disabled).toContain('msWebView2EnableMinimalWindow');
  });

  it('keeps the options Tauri would have set itself, which naming our own replaces', () => {
    expect(disabled).toEqual(expect.arrayContaining(['msWebOOUI', 'msPdfOOUI', 'msSmartScreenProtection']));
    // Without this the welcome sound would wait for a first click.
    expect(args).toContain('--autoplay-policy=no-user-gesture-required');
  });
});
