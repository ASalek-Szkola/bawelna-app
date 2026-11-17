// Converts the source art in art/ into small WebP sprites in src/assets/sprites/.
// Sprites are drawn at 32-40 px, so 128 px leaves room for high-DPI screens.
//
// Usage: npm run sprites
// To add alternative graphics, put e.g. art/zbieracz1-alt.png next to the
// original and run the script again.

import { readdir, mkdir } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const SRC = 'art';
const OUT = 'src/assets/sprites';
const MAX_SIZE = 128;

await mkdir(OUT, { recursive: true });
const files = (await readdir(SRC)).filter((f) => /\.(png|jpe?g|webp)$/i.test(f));

for (const file of files) {
  const name = path.parse(file).name;
  const out = path.join(OUT, `${name}.webp`);
  const info = await sharp(path.join(SRC, file))
    .resize(MAX_SIZE, MAX_SIZE, { fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 85, alphaQuality: 90 })
    .toFile(out);
  console.log(`${out}  ${info.width}x${info.height}  ${(info.size / 1024).toFixed(1)} kB`);
}
