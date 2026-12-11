// Copies the 20 starter fonts (latin subset, WOFF2) from the Fontsource npm packages into src-tauri/assets/fonts/, where the
// Rust shell embeds them (src-tauri/src/fonts.rs), together with each font's licence text. Run after changing a font package:
//   npm run fonts:collect
// The ids match BUNDLED_FONTS in src/engine/fonts.ts (a test keeps the two in step).
import { copyFileSync, existsSync, mkdirSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const VARIABLE = [
  'inter',
  'manrope',
  'dm-sans',
  'plus-jakarta-sans',
  'space-grotesk',
  'outfit',
  'sora',
  'work-sans',
  'nunito',
  'rubik',
  'archivo',
  'ibm-plex-sans',
  'fraunces',
  'playfair-display',
  'lora',
  'jetbrains-mono',
];
const STATIC = ['dm-serif-display', 'space-mono', 'ibm-plex-mono', 'bebas-neue'];
const out = 'src-tauri/assets/fonts';
mkdirSync(out, { recursive: true });
let total = 0;

function pick(dir, names) {
  for (const n of names) if (existsSync(join(dir, n))) return join(dir, n);
  throw new Error(`no latin WOFF2 in ${dir}; tried ${names.join(', ')}`);
}

for (const id of VARIABLE) {
  const pkg = `node_modules/@fontsource-variable/${id}`;
  const files = join(pkg, 'files');
  const from = pick(files, [
    `${id}-latin-wght-normal.woff2`,
    `${id}-latin-standard-normal.woff2`,
    `${id}-latin-full-normal.woff2`,
    `${id}-latin-opsz-normal.woff2`,
  ]);
  copyFileSync(from, join(out, `${id}.woff2`));
  if (existsSync(join(pkg, 'LICENSE'))) copyFileSync(join(pkg, 'LICENSE'), join(out, `${id}.LICENSE.txt`));
}
for (const id of STATIC) {
  const pkg = `node_modules/@fontsource/${id}`;
  copyFileSync(pick(join(pkg, 'files'), [`${id}-latin-400-normal.woff2`]), join(out, `${id}.woff2`));
  if (existsSync(join(pkg, 'LICENSE'))) copyFileSync(join(pkg, 'LICENSE'), join(out, `${id}.LICENSE.txt`));
}
for (const f of readdirSync(out))
  if (f.endsWith('.woff2')) {
    total += statSync(join(out, f)).size;
    console.log(f, statSync(join(out, f)).size);
  }
console.log('total bytes', total);
