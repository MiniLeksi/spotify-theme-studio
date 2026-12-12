// Puts the simple small drawing into the app icon. Run it after `npx tauri icon assets/app-icon/icon.png`, which makes
// every size from the detailed drawing; at 64 pixels and below that drawing's dots turn to fuzz.
import { copyFileSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const icons = join(root, 'src-tauri', 'icons');
const small = (size) => join(root, 'assets', 'app-icon', `small-${size}.png`);

// 32 comes first: Tauri uses the first picture in the file as the window's icon.
const pictures = [
  [32, small(32)],
  [16, small(16)],
  [24, small(24)],
  [48, small(48)],
  [64, small(64)],
  [128, join(icons, '128x128.png')],
  [256, join(icons, '128x128@2x.png')],
].map(([size, path]) => ({ size, data: readFileSync(path) }));

const head = Buffer.alloc(6);
head.writeUInt16LE(1, 2);
head.writeUInt16LE(pictures.length, 4);
let offset = head.length + 16 * pictures.length;
const table = pictures.map(({ size, data }) => {
  const entry = Buffer.alloc(16);
  entry.writeUInt8(size % 256, 0);
  entry.writeUInt8(size % 256, 1);
  entry.writeUInt16LE(1, 4);
  entry.writeUInt16LE(32, 6);
  entry.writeUInt32LE(data.length, 8);
  entry.writeUInt32LE(offset, 12);
  offset += data.length;
  return entry;
});
writeFileSync(join(icons, 'icon.ico'), Buffer.concat([head, ...table, ...pictures.map((p) => p.data)]));
copyFileSync(small(32), join(icons, '32x32.png'));
console.log(`icon.ico: ${pictures.map((p) => p.size).join(', ')}`);
