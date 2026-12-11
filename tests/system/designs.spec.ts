// My designs (I-009 U-02) in the REAL built app: a design saved from the window lands as a file in the data folder,
// is listed again after the page reloads, and Delete removes the file. The app opens on the studio with every menu folded.
import { $, $$, browser, expect } from '@wdio/globals';
import { existsSync, readdirSync, readFileSync, unlinkSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { openScreen } from './harness';

const tmp = fileURLToPath(new URL('../.tmp/system/', import.meta.url));

/** THEME_STUDIO_DATA_DIR/<app folder>/themes (src-tauri/src/places.rs): find it instead of hard-coding the app folder. */
function designsDir(): string {
  const data = `${tmp}data`;
  for (const entry of existsSync(data) ? readdirSync(data) : []) {
    if (entry !== 'spicetify' && existsSync(`${data}\\${entry}\\themes`)) return `${data}\\${entry}\\themes`;
  }
  return `${data}\\themes`;
}

function files(): string[] {
  const dir = designsDir();
  return existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.json')) : [];
}

describe('My designs in the built app', () => {
  before(async () => {
    // A clean start: remove only design files left by an earlier run of this spec.
    for (const file of files()) unlinkSync(`${designsDir()}\\${file}`);
    await browser.refresh();
    await $('h1').click(); // skip the welcome
  });

  it('opens on the studio, with the preview showing', async () => {
    await expect($('h2=Live preview')).toBeDisplayed();
  });

  it('saves a design as a file, lists it again after a reload, and Delete removes the file', async () => {
    await openScreen($, 'My designs');
    await $('input[aria-label="Name"]').setValue('System test design');
    await $('button=Save design').click();
    await expect($('li[aria-label="System test design"]')).toBeDisplayed();
    expect(files().length).toBe(1);
    const saved = JSON.parse(readFileSync(`${designsDir()}\\${files()[0] ?? ''}`, 'utf8')) as { name: string };
    expect(saved.name).toBe('System test design');

    await browser.refresh();
    await $('h1').click();
    await openScreen($, 'My designs');
    await expect($('li[aria-label="System test design"]')).toBeDisplayed();

    await $('li[aria-label="System test design"]').$('button=Delete').click();
    await $('button=Yes, delete').click();
    await browser.waitUntil(async () => (await $$('li[aria-label="System test design"]')).length === 0);
    expect(files().length).toBe(0);
  });
});
