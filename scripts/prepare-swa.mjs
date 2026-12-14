import { readFile, readdir, stat, unlink, rmdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const CONTENT_LIMIT = 262144000;
const VIDEO_ORIGIN = 'https://aiappsgbb.github.io/agentic-loop/videos/';

async function contentBytes(directory) {
  let bytes = 0;
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) bytes += await contentBytes(path);
    else if (entry.isFile()) bytes += (await stat(path)).size;
    else throw new Error(`Unsupported deployment entry: ${path}`);
  }
  return bytes;
}

export async function prepareSwaBuild(directory) {
  const configPath = join(directory, 'staticwebapp.config.json');
  const config = JSON.parse(await readFile(configPath, 'utf8'));
  const videoDirectory = join(directory, 'videos');
  const videos = await readdir(videoDirectory, { withFileTypes: true });
  for (const video of videos) {
    if (!video.isFile()) throw new Error(`Expected a video file: ${video.name}`);
  }
  const redirects = videos.map(video => ({
    route: `/videos/${video.name}`,
    redirect: VIDEO_ORIGIN + encodeURIComponent(video.name),
    statusCode: 302,
  }));
  config.routes = [...redirects, ...(config.routes ?? [])];
  // Missing media must match redirect rules rather than the SPA fallback.
  config.navigationFallback.exclude = [...new Set([
    ...(config.navigationFallback.exclude ?? []),
    '/videos/*',
  ])];
  await writeFile(configPath, JSON.stringify(config, null, 2) + '\n');
  for (const video of videos) await unlink(join(videoDirectory, video.name));
  await rmdir(videoDirectory);

  const bytes = await contentBytes(directory);
  if (bytes > CONTENT_LIMIT) {
    throw new Error(`SWA content is ${bytes} bytes, exceeding the ${CONTENT_LIMIT}-byte limit.`);
  }
  console.log(`SWA content: ${bytes}/${CONTENT_LIMIT} bytes; ${videos.length} videos served from GitHub Pages.`);
  return bytes;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await prepareSwaBuild('dist');
}
