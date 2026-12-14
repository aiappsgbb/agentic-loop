import { readdir, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const FILES = ['index.html', 'staticwebapp.config.json'];
const CONTENT_LIMIT = 16384;

export async function validateLegacySite(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  if (entries.length !== FILES.length || entries.some(entry => !entry.isFile() || !FILES.includes(entry.name))) {
    throw new Error(`Legacy SWA content must contain only ${FILES.join(' and ')}; no app assets or directories.`);
  }
  let bytes = 0;
  for (const entry of entries) {
    bytes += (await stat(join(directory, entry.name))).size;
  }
  if (bytes > CONTENT_LIMIT) {
    throw new Error(`Legacy SWA content is ${bytes} bytes, exceeding the ${CONTENT_LIMIT}-byte notice-only budget.`);
  }
  console.log(`Legacy SWA content: ${entries.length} files, ${bytes}/${CONTENT_LIMIT} bytes; notice only.`);
  return bytes;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await validateLegacySite(process.argv[2] ?? 'infra/legacy-site');
}
