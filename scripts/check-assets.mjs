// Fails if any file under src/assets is larger than the budget.
import { readdir, stat } from 'node:fs/promises';
import path from 'node:path';

const ROOT = 'src/assets';
const LIMIT_BYTES = 100 * 1024;

async function* walk(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) yield* walk(full);
    else yield full;
  }
}

const tooBig = [];
for await (const file of walk(ROOT)) {
  const { size } = await stat(file);
  if (size > LIMIT_BYTES) tooBig.push(`${file} (${(size / 1024).toFixed(0)} kB)`);
}

if (tooBig.length > 0) {
  console.error(`These assets are over ${LIMIT_BYTES / 1024} kB. Put the original in art/ and run "npm run sprites":`);
  for (const line of tooBig) console.error(`  ${line}`);
  process.exit(1);
}
console.log(`All assets under ${LIMIT_BYTES / 1024} kB.`);
